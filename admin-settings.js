function initMineStylePlayer(containerSelector, playerData) {
    'use strict';
    const $container = jQuery(containerSelector);
    const $mainVideo = $container.find('#dpk-main-video');
    const $videoPoster = $container.find('.dpk-video-poster');
    const $posterImage = $container.find('.dpk-poster-image');
    // ... 其他变量定义 ...

    function initPlayer() {
        // ... 初始化代码 ...
        bindEvents();
        // 初始化显示第一个视频的封面
        setPosterImage(getCurrentVideo().cover);
    }

    function setPosterImage(coverUrl) {
        if (coverUrl) {
            $posterImage.attr('src', coverUrl);
            $videoPoster.removeClass('hidden'); // 确保封面层显示
        }
    }

    function getCurrentVideo() {
        return playerData.videos[currentTabIndex][currentVideoIndex];
    }

    function playVideo(tabIndex, videoIndex) {
        // ... 播放逻辑 ...
        // 播放开始时隐藏封面
        $videoPoster.addClass('hidden');
    }

    function bindEvents() {
        // ... 绑定其他事件 ...
        $mainVideo.on('play', function() {
            $videoPoster.addClass('hidden');
        });

        // 当视频暂停或结束时，可以考虑显示封面（根据需求）
        // $mainVideo.on('pause ended', function() { ... });

        // 为导航按钮绑定事件 (下一步实现)
        // $container.find('.dpk-prev-btn').on('click', playPrevVideo);
        // $container.find('.dpk-next-btn').on('click', playNextVideo);
    }

    // 移除所有 generateVideoFrameForItem, captureVideoFrame 等相关函数

    // ... 其他函数 ...
}