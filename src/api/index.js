/**
 * @description API 统一导出
 * 旧版 model/ 目录已移除，此处提供兼容占位对象以避免 SCUI 模板组件报错
 */

// 上传接口兼容（scEditor/scUpload 使用）
const uploadFn = async () => ({ code: 200, data: {} })

export default {
	common: {
		upload: { post: uploadFn },
		uploadFile: { post: uploadFn },
		exportFile: { get: async () => ({}) },
		importFile: { post: uploadFn },
		file: {
			menu: { get: async () => ({ data: [] }) },
			list: { get: async () => ({ data: { rows: [], total: 0 } }) }
		}
	},
	system: {
		dic: { get: async () => ({ data: [] }) },
		dept: { list: { get: async () => ({ data: [] }) } },
		role: { list: { get: async () => ({ data: [] }) } },
		user: { list: { get: async () => ({ data: [] }) } },
		menu: { list: { get: async () => ({ data: [] }) } },
		log: { list: { get: async () => ({ data: [] }) } },
		table: {
			list: { get: async () => ({ data: [] }) },
			info: { get: async () => ({ data: {} }) }
		},
		tasks: { list: { get: async () => ({ data: [] }) } },
		app: { list: { get: async () => ({ data: [] }) }
		}
	},
	demo: {
		page: { get: async () => ({ data: { rows: [], total: 0 } }) }
	}
}
