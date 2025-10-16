function initDPKVideoPlayer(containerSelector, playerData) {
    'use strict';
    
    console.log('初始化播放器，数据:', playerData);
    
    const $container = jQuery(containerSelector);
    const $mainVideo = $container.find('#dpk-main-video');
    const $tabs = $container.find('.dpk-tab');
    const $videoItems = $container.find('.dpk-video-item');
    const $videosList = $container.find('.dpk-videos-list');
    const $videoPoster = $container.find('.dpk-video-poster');
    const $posterImage = $container.find('.dpk-poster-image');
    const $posterPlayBtn = $container.find('.dpk-poster-play-btn');
    const $centerControls = $container.find('.dpk-center-controls');
    const $prevBtn = $container.find('.dpk-prev-btn');
    const $nextBtn = $container.find('.dpk-next-btn');
    const $playPauseBtn = $container.find('.dpk-play-pause-btn');
    const $playIcon = $container.find('.dpk-play-icon');
    const $pauseIcon = $container.find('.dpk-pause-icon');
    
    let currentTabIndex = 0;
    let currentVideoIndex = 0;
    let isPlaying = false;
    let hideControlsTimer = null;

    function initPlayer() {
        console.log('初始化DPK视频播放器', playerData);
        
        if (!playerData.videos || !playerData.videos[0] || playerData.videos[0].length === 0) {
            console.error('没有找到视频数据');
            return;
        }
        
        bindEvents();
        updateNavButtons();
        updatePlayPauseButton();
        
        // 设置第一个视频的封面
        const firstVideo = playerData.videos[0][0];
        if (firstVideo) {
            setPosterImage(firstVideo.cover || playerData.defaultCover);
        }
        
        console.log('DPK视频播放器初始化完成');
    }

    function bindEvents() {
        console.log('绑定事件...');
        
        // 选项卡点击事件 - 修复绑定
        $tabs.on('click', function() {
            console.log('点击选项卡');
            const $tab = jQuery(this);
            const tabIndex = parseInt($tab.data('tab'));
            if (tabIndex === currentTabIndex) return;
            switchTab(tabIndex);
        });

        // 视频项点击事件 - 修复绑定
        $videosList.on('click', '.dpk-video-item', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const $item = jQuery(this);
            const tabIndex = parseInt($item.data('tab-index'));
            const videoIndex = parseInt($item.data('video-index'));
            
            console.log('点击视频项:', tabIndex, videoIndex, $item.data());
            
            if (tabIndex !== currentTabIndex) {
                switchTab(tabIndex);
            }
            playVideo(tabIndex, videoIndex);
        });

        // 中心控制按钮事件
        $prevBtn.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('点击上一集');
            playPrevVideo();
        });

        $nextBtn.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('点击下一集');
            playNextVideo();
        });

        $playPauseBtn.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('点击播放/暂停');
            togglePlayPause();
        });

        // 封面播放按钮点击事件
        $posterPlayBtn.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('点击封面播放按钮');
            playVideo(currentTabIndex, currentVideoIndex);
        });

        // 封面层点击事件
        $videoPoster.on('click', function(e) {
            if (e.target === this || jQuery(e.target).hasClass('dpk-poster-image')) {
                e.preventDefault();
                e.stopPropagation();
                console.log('点击封面层');
                playVideo(currentTabIndex, currentVideoIndex);
            }
        });

        // 视频事件监听
        $mainVideo.on('play', function() {
            console.log('视频开始播放');
            isPlaying = true;
            updatePlayPauseButton();
            $videoPoster.addClass('hidden');
            showCenterControlsTemporary();
        });

        $mainVideo.on('pause', function() {
            console.log('视频暂停');
            isPlaying = false;
            updatePlayPauseButton();
            showCenterControls();
        });

        $mainVideo.on('ended', function() {
            console.log('视频播放结束，准备播放下一个');
            playNextVideo();
        });

        $mainVideo.on('error', function(e) {
            console.error('视频加载错误:', e);
            // 如果视频加载错误，尝试播放下一个
            setTimeout(function() {
                playNextVideo();
            }, 2000);
        });

        $mainVideo.on('canplay', function() {
            console.log('视频可以播放');
        });

        // 视频点击事件
        $mainVideo.on('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('点击视频');
            togglePlayPause();
            showCenterControlsTemporary();
        });

        // 视频容器鼠标移动事件
        $container.find('.dpk-video-container').on('mousemove touchstart', function(e) {
            if (isPlaying) {
                showCenterControlsTemporary();
            }
        });
    }

    function switchTab(tabIndex) {
        console.log('切换选项卡:', tabIndex);
        
        if (!playerData.videos[tabIndex] || playerData.videos[tabIndex].length === 0) {
            console.error('该选项卡没有视频:', tabIndex);
            return;
        }

        // 更新选项卡状态
        $tabs.removeClass('active');
        $tabs.filter('[data-tab="' + tabIndex + '"]').addClass('active');

        // 更新当前选项卡
        currentTabIndex = tabIndex;
        currentVideoIndex = 0;

        // 渲染新选项卡的视频列表
        renderVideoList(tabIndex);
        
        // 播放新选项卡的第一个视频
        playVideo(tabIndex, 0);
    }

    function renderVideoList(tabIndex) {
        console.log('渲染视频列表，选项卡:', tabIndex);
        
        const videos = playerData.videos[tabIndex];
        if (!videos) return;

        $videosList.empty();

        videos.forEach((video, index) => {
            const isActive = (tabIndex === currentTabIndex && index === currentVideoIndex);
            const coverUrl = video.cover || playerData.defaultCover;
            
            const $item = jQuery(`
                <div class="dpk-video-item ${isActive ? 'active' : ''}" 
                     data-video-url="${video.url}"
                     data-video-title="${video.title}"
                     data-video-cover="${coverUrl}"
                     data-tab-index="${tabIndex}"
                     data-video-index="${index}">
                    <div class="dpk-item-cover">
                        <img src="${coverUrl}" alt="${video.title}" loading="lazy">
                    </div>
                    <div class="dpk-item-info">
                        <div class="dpk-item-title">${video.title}</div>
                    </div>
                </div>
            `);

            $videosList.append($item);
        });

        updateNavButtons();
    }

    function playVideo(tabIndex, videoIndex) {
        console.log('播放视频:', tabIndex, videoIndex);
        
        const videos = playerData.videos[tabIndex];
        if (!videos || !videos[videoIndex]) {
            console.error('视频不存在:', tabIndex, videoIndex);
            return;
        }

        const video = videos[videoIndex];
        const coverUrl = video.cover || playerData.defaultCover;

        console.log('播放视频数据:', video);

        // 更新当前状态
        currentTabIndex = tabIndex;
        currentVideoIndex = videoIndex;

        // 更新封面
        setPosterImage(coverUrl);

        // 更新视频列表激活状态
        $videosList.find('.dpk-video-item').removeClass('active');
        $videosList.find(`[data-tab-index="${tabIndex}"][data-video-index="${videoIndex}"]`).addClass('active');

        // 设置视频源
        $mainVideo.attr('src', video.url);
        
        // 尝试播放
        const playPromise = $mainVideo[0].play();
        if (playPromise !== undefined) {
            playPromise.then(() => {
                console.log('自动播放成功');
                isPlaying = true;
                updatePlayPauseButton();
                $videoPoster.addClass('hidden');
                hideCenterControlsWithDelay();
            }).catch(error => {
                console.log('自动播放被阻止:', error);
                // 自动播放被阻止时，显示封面和播放按钮
                $videoPoster.removeClass('hidden');
                isPlaying = false;
                updatePlayPauseButton();
                showCenterControls();
            });
        }

        // 更新导航按钮状态
        updateNavButtons();
    }

    function playPrevVideo() {
        console.log('播放上一集');
        if (currentVideoIndex > 0) {
            playVideo(currentTabIndex, currentVideoIndex - 1);
        }
    }

    function playNextVideo() {
        console.log('播放下一集');
        const currentVideos = playerData.videos[currentTabIndex];
        if (currentVideos && currentVideoIndex < currentVideos.length - 1) {
            playVideo(currentTabIndex, currentVideoIndex + 1);
        }
    }

    function togglePlayPause() {
        console.log('切换播放/暂停');
        
        if (!$mainVideo.attr('src')) {
            console.log('没有视频源，播放当前视频');
            playVideo(currentTabIndex, currentVideoIndex);
            return;
        }

        if ($mainVideo[0].paused) {
            $mainVideo[0].play().catch(error => {
                console.log('播放失败:', error);
            });
        } else {
            $mainVideo[0].pause();
        }
    }

    function updatePlayPauseButton() {
        if (isPlaying) {
            $playIcon.hide();
            $pauseIcon.show();
            $playPauseBtn.attr('title', '暂停');
        } else {
            $playIcon.show();
            $pauseIcon.hide();
            $playPauseBtn.attr('title', '播放');
        }
    }

    function updateNavButtons() {
        const currentVideos = playerData.videos[currentTabIndex];
        
        // 更新上一集按钮状态
        if (currentVideoIndex > 0) {
            $prevBtn.prop('disabled', false);
        } else {
            $prevBtn.prop('disabled', true);
        }

        // 更新下一集按钮状态
        if (currentVideos && currentVideoIndex < currentVideos.length - 1) {
            $nextBtn.prop('disabled', false);
        } else {
            $nextBtn.prop('disabled', true);
        }
    }

    function setPosterImage(coverUrl) {
        $posterImage.attr('src', coverUrl);
    }

    // 控制栏显示/隐藏功能
    function showCenterControls() {
        clearTimeout(hideControlsTimer);
        $centerControls.addClass('active');
    }

    function hideCenterControls() {
        $centerControls.removeClass('active');
    }

    function showCenterControlsTemporary() {
        showCenterControls();
        resetHideControlsTimer();
    }

    function hideCenterControlsWithDelay() {
        resetHideControlsTimer();
    }

    function resetHideControlsTimer() {
        clearTimeout(hideControlsTimer);
        if (isPlaying) {
            hideControlsTimer = setTimeout(() => {
                if (isPlaying) {
                    hideCenterControls();
                }
            }, 3000);
        }
    }

    // 初始化播放器
    initPlayer();
}

// 全局初始化函数
window.initDPKVideoPlayer = initDPKVideoPlayer;

jQuery(document).ready(function($) {
    console.log('文档加载完成，初始化播放器...');
    
    // 自动初始化已有的播放器
    $('.dpk-mine-style-player').each(function() {
        const $player = $(this);
        const playerId = '#' + $player.attr('id');
        
        console.log('找到播放器:', playerId);
        
        // 检查是否有内联数据
        const scriptContent = $player.find('script').html();
        if (scriptContent) {
            try {
                // 从脚本内容中提取数据
                const dataMatch = scriptContent.match(/var dpkPlayerData = ({[^;]+});/);
                if (dataMatch && dataMatch[1]) {
                    const playerData = JSON.parse(dataMatch[1]);
                    console.log('从内联脚本获取数据:', playerData);
                    initDPKVideoPlayer(playerId, playerData);
                    return;
                }
            } catch (e) {
                console.error('解析内联数据失败:', e);
            }
        }
        
        // 使用全局数据
        if (window.dpkPlayerData) {
            console.log('使用全局数据初始化:', window.dpkPlayerData);
            initDPKVideoPlayer(playerId, window.dpkPlayerData);
        }
    });
});