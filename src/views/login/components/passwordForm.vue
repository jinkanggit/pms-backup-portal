<template>
	<el-form ref="loginForm" :model="form" :rules="rules" label-width="0" size="large" @keyup.enter="login">
		<el-form-item prop="userName">
			<el-input v-model="form.userName" placeholder="请输入用户名" clearable>
				<template #prefix>
					<el-icon><el-icon-user /></el-icon>
				</template>
			</el-input>
		</el-form-item>
		<el-form-item prop="passWord">
			<el-input v-model="form.passWord" :type="showPassword ? 'text' : 'password'" placeholder="请输入密码" clearable>
				<template #prefix>
					<el-icon><el-icon-lock /></el-icon>
				</template>
				<template #suffix>
					<el-icon class="password-toggle" @click="showPassword = !showPassword">
						<el-icon-view v-if="showPassword" />
						<el-icon-hide v-else />
					</el-icon>
				</template>
			</el-input>
		</el-form-item>
		<el-form-item style="margin-bottom: 24px;">
			<el-checkbox v-model="form.rememberMe">记住密码</el-checkbox>
		</el-form-item>
		<el-form-item>
			<el-button type="primary" style="width: 100%;" :loading="isLogin" @click="login">登 录</el-button>
		</el-form-item>
	</el-form>
</template>

<script>
	import { ElNotification } from 'element-plus'
	import { getInfo } from '@/api/user'

	export default {
		data() {
			return {
				showPassword: false,
				form: {
					userName: "",
					passWord: "",
					rememberMe: false
				},
				rules: {
					userName: [
						{ required: true, message: '请输入用户名', trigger: 'blur' }
					],
					passWord: [
						{ required: true, message: '请输入密码', trigger: 'blur' }
					]
				},
				isLogin: false
			}
		},
		mounted() {
			const savedUserName = this.$TOOL.data.get("LOGIN_USER_NAME")
			const savedRememberMe = this.$TOOL.data.get("LOGIN_REMEMBER_ME")
			if (savedRememberMe) {
				this.form.userName = savedUserName || ""
				this.form.rememberMe = true
			}
		},
		methods: {
			async login() {
				const validate = await this.$refs.loginForm.validate().catch(() => {})
				if (!validate) { return false }

				this.isLogin = true

				try {
					const res = await this.$HTTP.post('/blog/user/login', {
						userName: this.form.userName,
						passWord: this.form.passWord
					})

					if (res.code === 200) {
						// Save or clear remembered credentials (only username, never password)
						if (this.form.rememberMe) {
							this.$TOOL.data.set("LOGIN_USER_NAME", this.form.userName)
							this.$TOOL.data.set("LOGIN_REMEMBER_ME", true)
						} else {
							this.$TOOL.data.remove("LOGIN_USER_NAME")
							this.$TOOL.data.remove("LOGIN_REMEMBER_ME")
						}

						// Store token
						const token = res.data.token || res.data
						this.$TOOL.cookie.set("TOKEN", token)

						// Fetch user info after login
						try {
							const infoRes = await getInfo(token)
							if (infoRes && infoRes.code === 200 && infoRes.data) {
								this.$TOOL.data.set("USER_INFO", infoRes.data)
							} else if (res.data.userName) {
								this.$TOOL.data.set("USER_INFO", res.data)
							}
						} catch (e) {
							// Fallback: store basic info from login response
							if (res.data.userName) {
								this.$TOOL.data.set("USER_INFO", res.data)
							}
						}

						ElNotification.success({
							title: '登录成功',
							message: '欢迎回来！'
						})

						// Redirect
						const redirect = this.$router.currentRoute.value.query.redirect || '/'
						this.$router.replace(redirect)
					} else {
						ElNotification.error({
							title: '登录失败',
							message: res.msg || res.message || '用户名或密码错误'
						})
					}
				} catch (e) {
					ElNotification.error({
						title: '登录失败',
						message: '网络错误，请稍后重试'
					})
				} finally {
					this.isLogin = false
				}
			}
		}
	}
</script>

<style scoped>
	.password-toggle {
		cursor: pointer;
	}
</style>
