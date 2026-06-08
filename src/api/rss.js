import request from '@/api/request'

// ========== 文件夹 ==========

export function getRssFolderTree() {
    return request({
        url: '/rss/folder/tree',
        method: 'get'
    })
}

export function getRssFolderList() {
    return request({
        url: '/rss/folder/list',
        method: 'get'
    })
}

export function createRssFolder(data) {
    return request({
        url: '/rss/folder/create',
        method: 'post',
        data
    })
}

export function updateRssFolder(data) {
    return request({
        url: '/rss/folder/update',
        method: 'post',
        data
    })
}

export function deleteRssFolder(id) {
    return request({
        url: '/rss/folder/delete',
        method: 'post',
        params: { id }
    })
}

// ========== 订阅源 ==========

export function getRssSourceList(query) {
    return request({
        url: '/rss/source/list',
        method: 'post',
        data: query
    })
}

export function addRssSource(data) {
    return request({
        url: '/rss/source/create',
        method: 'post',
        data
    })
}

export function updateRssSource(data) {
    return request({
        url: '/rss/source/update',
        method: 'post',
        data
    })
}

export function deleteRssSource(id) {
    return request({
        url: '/rss/source/delete',
        method: 'post',
        params: { id }
    })
}

export function getRssSourceDetail(id) {
    return request({
        url: '/rss/source/get',
        method: 'post',
        params: { id }
    })
}

export function refreshRssSource(id) {
    return request({
        url: '/rss/source/fetch',
        method: 'post',
        params: { id }
    })
}

export function getRssRawContent(id) {
    return request({
        url: '/rss/source/rawXml',
        method: 'post',
        params: { id }
    })
}

export function getRssSourceMeta(id) {
    return request({
        url: '/rss/source/meta',
        method: 'post',
        params: { id }
    })
}

// ========== 订阅源发现 ==========

export function discoverFeeds(url) {
    return request({
        url: '/rss/discovery/discover',
        method: 'post',
        params: { url }
    })
}

// ========== OPML ==========

export function importOpml(file) {
    const formData = new FormData()
    formData.append('file', file)
    return request({
        url: '/rss/source/opml/import',
        method: 'post',
        data: formData,
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    })
}

export function exportOpml() {
    return request({
        url: '/rss/source/opml/export',
        method: 'get',
        responseType: 'blob'
    })
}

// ========== 文章 ==========

export function getRssArticleList(query) {
    return request({
        url: '/rss/article/list',
        method: 'post',
        data: query
    })
}

export function getRssArticleDetail(id) {
    return request({
        url: '/rss/article/get',
        method: 'post',
        params: { id }
    })
}

export function markArticleAsRead(id) {
    return request({
        url: '/rss/article/markRead',
        method: 'post',
        params: { id }
    })
}

export function markArticleAsUnread(id) {
    return request({
        url: '/rss/article/markUnread',
        method: 'post',
        params: { id }
    })
}

export function toggleArticleStar(id) {
    return request({
        url: '/rss/article/toggleStar',
        method: 'post',
        params: { id }
    })
}

export function batchMarkAsRead(ids) {
    return request({
        url: '/rss/article/batchRead',
        method: 'post',
        data: ids
    })
}

export function getUnreadCount() {
    return request({
        url: '/rss/article/unreadCount',
        method: 'get'
    })
}

export function getStarredCount() {
    return request({
        url: '/rss/article/starredCount',
        method: 'get'
    })
}

export function exportArticle(id, format) {
    return request({
        url: '/rss/article/export',
        method: 'get',
        params: { id, format },
        responseType: 'blob'
    })
}

// ========== 统计 ==========

export function recordRead(articleId, readDurationSec, scrollPercent) {
    return request({
        url: '/rss/stat/record',
        method: 'post',
        params: { articleId, readDurationSec, scrollPercent }
    })
}

export function getRssStats() {
    return request({
        url: '/rss/stat/overview',
        method: 'get'
    })
}
