<?php
if (!defined('ABSPATH')) { exit; }

define('DPK_VIDEO_PLAYER_VERSION', '6.1.0');
define('DPK_VIDEO_PLAYER_URL', plugin_dir_url(__FILE__));
define('DPK_VIDEO_PLAYER_PATH', plugin_dir_path(__FILE__));

class DPKVideoPlayer {
    private static $instance = null;

    public static function get_instance() {
        if (null === self::$instance) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        add_action('init', array($this, 'init'));
    }

    public function init() {
        add_shortcode('dpk_player', array($this, 'player_shortcode'));
        add_action('wp_enqueue_scripts', array($this, 'enqueue_scripts'));
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
    }

    public function enqueue_scripts() {
        if (is_singular()) {
            wp_enqueue_style('dpk-video-player', DPK_VIDEO_PLAYER_URL . 'assets/dpk-video-player.css', array(), DPK_VIDEO_PLAYER_VERSION);
            wp_enqueue_script('dpk-video-player', DPK_VIDEO_PLAYER_URL . 'assets/dpk-video-player.js', array('jquery'), DPK_VIDEO_PLAYER_VERSION, true);
        }
    }

    public function add_admin_menu() {
        add_options_page(
            'DPK Video Player 设置',
            'DPK Video Player',
            'manage_options',
            'dpk-video-player-settings',
            array($this, 'admin_settings_page')
        );
    }

    public function register_settings() {
        register_setting('dpk_video_player_settings', 'dpk_default_cover_url');
        
        add_settings_section(
            'dpk_cover_settings',
            '封面设置',
            array($this, 'cover_section_callback'),
            'dpk-video-player-settings'
        );

        add_settings_field(
            'dpk_default_cover_url',
            '默认封面图片URL',
            array($this, 'default_cover_url_callback'),
            'dpk-video-player-settings',
            'dpk_cover_settings'
        );
    }

    public function cover_section_callback() {
        echo '<p>设置视频播放器的封面显示选项</p>';
    }

    public function default_cover_url_callback() {
        $value = get_option('dpk_default_cover_url', DPK_VIDEO_PLAYER_URL . 'assets/default-cover.jpg');
        echo '<input type="url" name="dpk_default_cover_url" value="' . esc_attr($value) . '" class="regular-text" />';
        echo '<p class="description">当视频没有单独封面时使用的默认封面图片</p>';
    }

    public function admin_settings_page() {
        if (!current_user_can('manage_options')) {
            return;
        }
        ?>
        <div class="wrap">
            <h1>DPK Video Player 设置</h1>
            <form method="post" action="options.php">
                <?php
                settings_fields('dpk_video_player_settings');
                do_settings_sections('dpk-video-player-settings');
                submit_button();
                ?>
            </form>
            <div class="dpk-admin-info">
                <h3>使用说明</h3>
                <p><strong>短代码格式：</strong></p>
                <pre><code>[dpk_player type="电影^直播^剧集" vid="电影1$视频URL1$封面URL1,电影2$视频URL2$封面URL2^直播1$视频URL3$封面URL3"]</code></pre>
                <p><strong>封面优先级：</strong></p>
                <ol>
                    <li>视频单独封面</li>
                    <li>默认封面（此处设置）</li>
                </ol>
            </div>
        </div>
        <?php
    }

    public function player_shortcode($atts, $content = null) {
        $atts = shortcode_atts(array(
            'type' => '电影^直播^剧集',
            'vid' => ''
        ), $atts);

        $tabs = explode('^', $atts['type']);
        $videos_data = $this->parse_videos_data($atts['vid'], count($tabs));
        $default_cover = get_option('dpk_default_cover_url', DPK_VIDEO_PLAYER_URL . 'assets/default-cover.jpg');
        
        $player_id = 'dpk-player-' . uniqid();
        
        ob_start();
        ?>
        <div id="<?php echo $player_id; ?>" class="dpk-mine-style-player">
           <!-- 播放器区域 -->
<div class="dpk-video-container">
    <video id="dpk-main-video" controls playsinline webkit-playsinline>
        您的浏览器不支持HTML5视频播放
    </video>
    
    <!-- 封面层 -->
    <div class="dpk-video-poster">
        <?php 
        $first_video_cover = $default_cover;
        if (isset($videos_data[0][0]['cover']) && !empty($videos_data[0][0]['cover'])) {
            $first_video_cover = $videos_data[0][0]['cover'];
        }
        ?>
        <img src="<?php echo esc_url($first_video_cover); ?>" alt="视频封面" class="dpk-poster-image">
        
        <!-- 封面播放按钮 -->
        <div class="dpk-poster-play-btn">
            <svg width="80" height="80" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="38" fill="rgba(0,0,0,0.7)" stroke="white" stroke-width="2"/>
                <polygon points="30,25 30,55 50,40" fill="white"/>
            </svg>
        </div>
    </div>
    
    <!-- 中心导航控制栏 -->
    <div class="dpk-center-controls">
        <button class="dpk-control-btn dpk-prev-btn" title="上一集">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
            </svg>
        </button>
        <button class="dpk-control-btn dpk-play-pause-btn" title="播放">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="white" class="dpk-play-icon">
                <path d="M8 5v14l11-7z"/>
            </svg>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="white" class="dpk-pause-icon" style="display:none;">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
            </svg>
        </button>
        <button class="dpk-control-btn dpk-next-btn" title="下一集">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
            </svg>
        </button>
    </div>
</div>

<!-- 选项卡 -->
<div class="dpk-tabs-container">
    <?php foreach ($tabs as $index => $tab): ?>
        <div class="dpk-tab <?php echo $index === 0 ? 'active' : ''; ?>" data-tab="<?php echo $index; ?>">
            <?php echo esc_html(trim($tab)); ?>
        </div>
    <?php endforeach; ?>
</div>

<!-- 视频列表 -->
<div class="dpk-videos-list">
    <?php 
    $first_tab_videos = isset($videos_data[0]) ? $videos_data[0] : array();
    foreach ($first_tab_videos as $video_index => $video): 
        $cover_url = !empty($video['cover']) ? $video['cover'] : $default_cover;
    ?>
        <div class="dpk-video-item <?php echo $video_index === 0 ? 'active' : ''; ?>" 
             data-video-url="<?php echo esc_url($video['url']); ?>" 
             data-video-title="<?php echo esc_attr($video['title']); ?>"
             data-video-cover="<?php echo esc_url($cover_url); ?>"
             data-tab-index="0" 
             data-video-index="<?php echo $video_index; ?>">
            <div class="dpk-item-cover">
                <img src="<?php echo esc_url($cover_url); ?>" alt="<?php echo esc_attr($video['title']); ?>">
                <!-- 移除列表中的播放图标 -->
            </div>
            <div class="dpk-item-info">
                <div class="dpk-item-title"><?php echo esc_html($video['title']); ?></div>
            </div>
        </div>
    <?php endforeach; ?>
</div>

<script type="text/javascript">
    jQuery(document).ready(function($) {
        var dpkPlayerData = {
            tabs: <?php echo json_encode($tabs); ?>,
            videos: <?php echo json_encode($videos_data); ?>,
            defaultCover: '<?php echo esc_url($default_cover); ?>'
        };
        
        // 直接初始化播放器，不依赖全局函数
        if (window.dpkPlayerData) {
            initDPKVideoPlayer('#<?php echo $player_id; ?>', window.dpkPlayerData);
        } else {
            window.dpkPlayerData = dpkPlayerData;
            initDPKVideoPlayer('#<?php echo $player_id; ?>', dpkPlayerData);
        }
    });
</script>
        <?php
        return ob_get_clean();
    }

    private function parse_videos_data($vid_string, $tab_count) {
        $videos_by_tab = array();
        for ($i = 0; $i < $tab_count; $i++) {
            $videos_by_tab[$i] = array();
        }
        
        if (empty($vid_string)) {
            return $videos_by_tab;
        }

        $tab_video_groups = explode('^', $vid_string);
        
        foreach ($tab_video_groups as $tab_index => $video_group) {
            if ($tab_index >= $tab_count) {
                continue;
            }
            
            $video_entries = explode(',', trim($video_group));
            
            foreach ($video_entries as $entry) {
                $parts = explode('$', trim($entry));
                if (count($parts) >= 2) {
                    $title = trim($parts[0]);
                    $url = trim($parts[1]);
                    $cover = (count($parts) >= 3 && !empty(trim($parts[2]))) ? trim($parts[2]) : '';
                    
                    $videos_by_tab[$tab_index][] = array(
                        'title' => $title,
                        'url' => $url,
                        'cover' => $cover
                    );
                }
            }
        }
        
        return $videos_by_tab;
    }
}

DPKVideoPlayer::get_instance();