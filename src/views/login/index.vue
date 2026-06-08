<template>
	<div class="login_bg">
		<div class="login_left" :style="backgroundStyle">
			<div class="login_left__overlay"></div>
			<div class="login_left__content">
				<h1>个人博客管理系统</h1>
				<p>Personal Blog Management System</p>
			</div>
			<div class="login_left__bottom">
				© {{ $CONFIG.APP_NAME }} {{ $CONFIG.APP_VER }}
			</div>
		</div>
		<div class="login_main">
			<div class="login_config">
				<el-button :icon="config.dark ? 'el-icon-sunny' : 'el-icon-moon'" circle type="info" @click="configDark"></el-button>
			</div>
			<div class="login-form">
				<div class="login-header">
					<div class="logo">
						<img alt="Logo" src="img/logo.png">
					</div>
					<h2 class="login-title">个人博客管理系统</h2>
				</div>
				<password-form></password-form>
			</div>
		</div>
	</div>
</template>

<script>
	import passwordForm from './components/passwordForm'

	export default {
		components: {
			passwordForm
		},
		data() {
			return {
				config: {
					lang: this.$TOOL.data.get('APP_LANG') || this.$CONFIG.LANG,
					dark: this.$TOOL.data.get('APP_DARK') || false
				},
				backgroundImage: '',
				defaultBackgroundImage: 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Modern%20technology%20workspace%20with%20blue%20holographic%20data%20visualization%20floating%20in%20air%2C%20sleek%20office%20environment%2C%20futuristic%20UI%20elements%2C%20clean%20minimalist%20design%2C%20blue%20and%20white%20color%20scheme&image_size=landscape_16_9'
			}
		},
		computed: {
			backgroundStyle() {
				const img = this.backgroundImage || this.defaultBackgroundImage
				return {
					backgroundImage: `url(${img})`
				}
			}
		},
		watch: {
			'config.dark'(val) {
				if (val) {
					document.documentElement.classList.add("dark")
					this.$TOOL.data.set("APP_DARK", val)
				} else {
					document.documentElement.classList.remove("dark")
					this.$TOOL.data.remove("APP_DARK")
				}
			}
		},
		created() {
			this.$TOOL.cookie.remove("TOKEN")
			this.$TOOL.data.remove("USER_INFO")
			this.$TOOL.data.remove("MENU")
			this.$TOOL.data.remove("PERMISSIONS")
			this.$TOOL.data.remove("DASHBOARDGRID")
			this.$TOOL.data.remove("grid")
			this.$store.commit("clearViewTags")
			this.$store.commit("clearKeepLive")
			this.$store.commit("clearIframeList")
		},
		mounted() {
			this.loadBackgroundImage()
		},
		methods: {
			configDark() {
				this.config.dark = this.config.dark ? false : true
			},
			async loadBackgroundImage() {
				try {
					const res = await this.$HTTP.get('/blog/api/system/config/value/login.background.image')
					if (res && res.data) {
						this.backgroundImage = res.data
					}
				} catch (e) {
					// use default image
				}
			}
		}
	}
</script>

<style scoped>
	.login_bg {
		width: 100%;
		height: 100%;
		background: var(--el-bg-color);
		display: flex;
	}

	/* Left panel - background image area */
	.login_left {
		width: 45%;
		background-color: #1a1a2e;
		background-size: cover;
		background-position: center center;
		background-repeat: no-repeat;
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.login_left__overlay {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		bottom: 0;
		background: rgba(0, 0, 0, 0.45);
		z-index: 1;
	}

	.login_left__content {
		position: relative;
		z-index: 2;
		text-align: center;
		padding: 40px;
	}

	.login_left__content h1 {
		color: #fff;
		font-size: 36px;
		font-weight: 700;
		letter-spacing: 4px;
		margin-bottom: 16px;
		text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
	}

	.login_left__content p {
		color: rgba(255, 255, 255, 0.85);
		font-size: 16px;
		letter-spacing: 2px;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.3);
	}

	.login_left__bottom {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		color: rgba(255, 255, 255, 0.6);
		padding: 30px 40px;
		font-size: 13px;
		z-index: 2;
		background-image: linear-gradient(transparent, rgba(0, 0, 0, 0.4));
	}

	/* Right panel - login form area */
	.login_main {
		width: 55%;
		overflow: auto;
		display: flex;
		position: relative;
	}

	.login_config {
		position: absolute;
		top: 20px;
		right: 20px;
	}

	.login-form {
		width: 400px;
		margin: auto;
		padding: 20px 0;
	}

	.login-header {
		text-align: center;
		margin-bottom: 40px;
	}

	.login-header .logo {
		display: flex;
		justify-content: center;
		margin-bottom: 20px;
	}

	.login-header .logo img {
		width: 56px;
		height: 56px;
	}

	.login-title {
		font-size: 24px;
		font-weight: 600;
		color: var(--el-text-color-primary);
		letter-spacing: 2px;
	}

	/* Responsive */
	@media (max-width: 1200px) {
		.login-form {
			width: 340px;
		}
	}

	@media (max-width: 1000px) {
		.login_bg {
			flex-direction: column;
		}
		.login_left {
			display: none;
		}
		.login_main {
			width: 100%;
			display: block;
		}
		.login_main .login_config {
			position: static;
			padding: 20px 20px 0 20px;
			text-align: right;
		}
		.login-form {
			width: 100%;
			padding: 20px 40px;
		}
	}
</style>
