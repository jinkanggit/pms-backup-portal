// 静态路由配置
// 图标使用 Element Plus 图标组件名，格式为 ElIcon + PascalCase
// 例如: DataBoard -> ElIconDataBoard, Document -> ElIconDocument

const routes = [
	{
		name: 'dashboard',
		path: '/dashboard',
		meta: { title: '控制台', icon: 'ElIconDataBoard' },
		component: 'home/index'
	},
	{
		name: 'articles',
		path: '/articles',
		meta: { title: '博客管理', icon: 'ElIconDocument' },
		children: [
			{ name: 'articlesList', path: '/articles/list', meta: { title: '文章列表', icon: 'ElIconDocument' }, component: 'articles/list' },
			{ name: 'articlesAdd', path: '/articles/add/:articleId?', meta: { title: '发布文章', icon: 'ElIconEdit' }, component: 'articles/add' },
			{ name: 'tagList', path: '/articles/tagList', meta: { title: '标签管理', icon: 'ElIconPriceTag' }, component: 'tag/list' },
			{ name: 'categoryTree', path: '/articles/categoryTree', meta: { title: '目录管理', icon: 'ElIconFolder' }, component: 'categories/add' }
		]
	},
	{
		name: 'event',
		path: '/event',
		meta: { title: '个人事务', icon: 'ElIconCalendar' },
		children: [
			{ name: 'eventList', path: '/event/list', meta: { title: '事务列表', icon: 'ElIconCalendar' }, component: 'event/list' },
			{ name: 'eventCalendar', path: '/event/calendar', meta: { title: '日历视图', icon: 'ElIconCalendar' }, component: 'event/calendar' },
			{ name: 'eventAdd', path: '/event/add/:eventId?', meta: { title: '新建事务', icon: 'ElIconEdit' }, component: 'event/add' }
		]
	},
	{
		name: 'system',
		path: '/system',
		meta: { title: '系统管理', icon: 'ElIconSetting' },
		children: [
			{ name: 'systemConfig', path: '/system/config', meta: { title: '系统配置', icon: 'ElIconSetting' }, component: 'system/config' },
			{ name: 'systemDatabase', path: '/system/database', meta: { title: '数据库管理', icon: 'ElIconCoin' }, component: 'database/control' },
			{ name: 'taskCenter', path: '/task', meta: { title: '任务中心', icon: 'ElIconList' }, component: 'task/index' },
			{ name: 'userList', path: '/user/list', meta: { title: '用户管理', icon: 'ElIconUser' }, component: 'user/list' }
		]
	},
	{
		name: 'ai',
		path: '/ai',
		meta: { title: 'AI助手', icon: 'ElIconCpu' },
		children: [
			{ name: 'aiChat', path: '/ai/chat', meta: { title: 'AI聊天', icon: 'ElIconChatDotRound' }, component: 'ai/chat' },
			{ name: 'aiVoice', path: '/ai/voice', meta: { title: '语音助手', icon: 'ElIconMicrophone' }, component: 'ai/voice' }
		]
	},
	{
		name: 'tools',
		path: '/tools',
		meta: { title: '工具管理', icon: 'ElIconSetUp' },
		children: [
			{ name: 'bookmarkList', path: '/bookmark/list', meta: { title: '书签列表', icon: 'ElIconCollection' }, component: 'bookmark/list' },
			{ name: 'rssSource', path: '/rss/source', meta: { title: '订阅源管理', icon: 'ElIconReading' }, component: 'rss/sourceList' },
            { name: 'rssRaw', path: '/rss/raw', meta: { title: '原始内容', icon: 'ElIconDocument' }, component: 'rss/rawContent' },
            { name: 'rssArticles', path: '/rss/articles', meta: { title: '文章阅读', icon: 'ElIconNotebook' }, component: 'rss/articleReader' },
            { name: 'RssArticleDetail', path: '/rss/article/:id', meta: { title: '文章详情', icon: 'ElIconDocument', hidden: true }, component: 'rss/ArticleDetail' },
            { name: 'RssStatistics', path: '/rss/statistics', meta: { title: '阅读统计', icon: 'ElIconDataAnalysis' }, component: 'rss/Statistics' }
		]
	},
	{
		name: 'note',
		path: '/note',
		meta: { title: '笔记管理', icon: 'ElIconNotebook' },
		children: [
			{ name: 'noteList', path: '/note/list', meta: { title: '笔记列表', icon: 'ElIconNotebook' }, component: 'note/list' },
			{ name: 'noteEdit', path: '/note/edit/:noteId?', meta: { title: '编辑笔记', icon: 'ElIconEdit', hidden: true }, component: 'note/edit' }
		]
	},
	{
		name: 'album',
		path: '/album',
		meta: { title: '相册管理', icon: 'ElIconPicture' },
		children: [
			{ name: 'albumList', path: '/album/list', meta: { title: '相册列表', icon: 'ElIconPicture' }, component: 'album/index' },
			{ name: 'albumDetail', path: '/album/detail/:albumId', meta: { title: '相册详情', icon: 'ElIconPictureFilled', hidden: true }, component: 'album/detail' }
		]
	}
]

export default routes;
