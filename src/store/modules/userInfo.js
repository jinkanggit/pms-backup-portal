import tool from '@/utils/tool'
import { login as loginApi, logout as logoutApi, getInfo as getInfoApi } from '@/api/user'

export default {
	namespaced: true,
	state: {
		token: tool.cookie.get("TOKEN") || '',
		userInfo: tool.data.get("USER_INFO") || null
	},
	mutations: {
		SET_TOKEN(state, token) {
			state.token = token
			if (token) {
				tool.cookie.set("TOKEN", token)
			} else {
				tool.cookie.remove("TOKEN")
			}
		},
		SET_USER_INFO(state, userInfo) {
			state.userInfo = userInfo
			if (userInfo) {
				tool.data.set("USER_INFO", userInfo)
			} else {
				tool.data.remove("USER_INFO")
			}
		},
		CLEAR_USER(state) {
			state.token = ''
			state.userInfo = null
			tool.cookie.remove("TOKEN")
			tool.data.remove("USER_INFO")
		}
	},
	actions: {
		async login({ commit }, { userName, passWord, rememberMe }) {
			const res = await loginApi({ userName, passWord })
			if (res.code === 200) {
				const token = res.data.token || res.data
				commit('SET_TOKEN', token)
				if (res.data.userInfo) {
					commit('SET_USER_INFO', res.data.userInfo)
				} else if (res.data.userName) {
					commit('SET_USER_INFO', res.data)
				}
				if (rememberMe) {
					tool.data.set("LOGIN_USER_NAME", userName)
					tool.data.set("LOGIN_REMEMBER_ME", true)
				} else {
					tool.data.remove("LOGIN_USER_NAME")
					tool.data.remove("LOGIN_REMEMBER_ME")
				}
			}
			return res
		},
		async logout({ commit }) {
			try {
				await logoutApi()
			} catch (e) {
				// 即使接口报错也清除本地状态
			}
			commit('CLEAR_USER')
		},
		async getUserInfo({ commit, state }) {
			const res = await getInfoApi(state.token)
			if (res.code === 200 && res.data) {
				commit('SET_USER_INFO', res.data)
				return res.data
			}
			return state.userInfo
		}
	}
}
