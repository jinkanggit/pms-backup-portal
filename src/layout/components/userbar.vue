<template>
	<div class="user-bar">
		<div class="panel-item hidden-sm-and-down" @click="search">
			<el-icon><el-icon-search /></el-icon>
		</div>
		<div class="screen panel-item hidden-sm-and-down" @click="screen">
			<el-icon><el-icon-full-screen /></el-icon>
		</div>
		<div class="tasks panel-item" @click="tasks">
			<el-icon><el-icon-sort /></el-icon>
		</div>
		<el-dropdown class="user panel-item" trigger="click" @command="handleUser">
			<div class="user-avatar">
				<el-avatar :size="30" :src="userAvatar">{{ userAvatar ? '' : userNameF }}</el-avatar>
				<label>{{ userName }}</label>
				<el-icon class="el-icon--right"><el-icon-arrow-down /></el-icon>
			</div>
			<template #dropdown>
				<el-dropdown-menu>
					<el-dropdown-item command="uc">帐号信息</el-dropdown-item>
					<el-dropdown-item command="avatar">修改头像</el-dropdown-item>
					<el-dropdown-item command="clearCache">清除缓存</el-dropdown-item>
					<el-dropdown-item divided command="outLogin">退出登录</el-dropdown-item>
				</el-dropdown-menu>
			</template>
		</el-dropdown>
	</div>

	<el-dialog v-model="searchVisible" :width="700"  title="搜索" center destroy-on-close>
		<search @success="searchVisible=false"></search>
	</el-dialog>

	<tasks ref="tasksRef"></tasks>

	<!-- 头像修改弹窗 -->
	<el-dialog v-model="avatarDialogVisible" title="修改头像" width="500px" :close-on-click-modal="false" destroy-on-close @closed="onAvatarDialogClosed">
		<div class="avatar-dialog-content">
			<!-- 步骤1：选择图片 -->
			<div v-if="!cropImgSrc" class="avatar-upload-area" @click="pickFile">
				<el-icon :size="48" color="#c0c4cc"><el-icon-plus /></el-icon>
				<p>点击选择图片</p>
				<p class="avatar-upload-tip">支持 JPG/PNG 格式，大小不超过 5MB</p>
			</div>
			<!-- 步骤2：裁切图片 -->
			<div v-else class="avatar-crop-area">
				<div class="avatar-crop-container">
					<img ref="cropImage" :src="cropImgSrc" style="max-width: 100%; display: block;">
				</div>
				<div class="avatar-crop-preview">
					<p>预览</p>
					<div class="avatar-preview-circle">
						<img ref="previewImage" :src="cropImgSrc">
					</div>
				</div>
			</div>
		</div>
		<input type="file" ref="fileInput" accept="image/jpeg,image/png,image/gif,image/webp" style="display:none" @change="onFileChange">
		<template #footer>
			<el-button v-if="cropImgSrc" @click="rePickFile">重新选择</el-button>
			<el-button v-if="cropImgSrc" type="primary" :loading="uploading" @click="uploadAvatar">确认上传</el-button>
			<el-button v-else type="primary" @click="pickFile">选择图片</el-button>
		</template>
	</el-dialog>
</template>

<script>
	import search from './search.vue'
	import tasks from './tasks.vue'
	import Cropper from 'cropperjs'
	import 'cropperjs/dist/cropper.css'
	import { uploadAvatar as uploadAvatarApi } from '@/api/user'

	export default {
		components: {
			search,
			tasks
		},
		data(){
			return {
				userName: "",
				userNameF: "",
				userAvatar: "",
				searchVisible: false,
				avatarDialogVisible: false,
				cropImgSrc: "",
				cropper: null,
				uploading: false
			}
		},
		created() {
			this.loadUserInfo();
		},
		methods: {
			loadUserInfo() {
			this.$store.dispatch('userInfo/getUserInfo').then(info => {
				if (info) {
					this.userName = info.nickName || info.userName || "Admin";
					this.userNameF = this.userName.substring(0,1);
					this.userAvatar = info.avatar || "";
				}
			}).catch(() => {
				var userInfo = this.$TOOL.data.get("USER_INFO");
				if (userInfo) {
					this.userName = userInfo.nickName || userInfo.userName || "Admin";
					this.userNameF = this.userName.substring(0,1);
					this.userAvatar = userInfo.avatar || "";
				} else {
					this.userName = "Admin";
					this.userNameF = "A";
					this.userAvatar = "";
				}
			});
		},
			//个人信息
			handleUser(command) {
				if(command == "uc"){
					this.$router.push({path: '/usercenter'});
				}
				if(command == "cmd"){
					this.$router.push({path: '/cmd'});
				}
				if(command == "avatar"){
					this.avatarDialogVisible = true;
				}
				if(command == "clearCache"){
					this.$confirm('清除缓存会将系统初始化，包括登录状态、主题、语言设置等，是否继续？','提示', {
						type: 'info',
					}).then(() => {
						const loading = this.$loading()
						this.$TOOL.data.clear()
						this.$router.replace({path: '/login'})
						setTimeout(()=>{
							loading.close()
							location.reload()
						},1000)
					}).catch(() => {
						//取消
					})
				}
				if(command == "outLogin"){
					this.$confirm('确认是否退出当前用户？','提示', {
						type: 'warning',
						confirmButtonText: '退出',
						confirmButtonClass: 'el-button--danger'
					}).then(() => {
						this.$store.dispatch('userInfo/logout').then(() => {
							this.$router.replace({path: '/login'});
						})
					}).catch(() => {
						//取消退出
					})
				}
			},
			//全屏
			screen(){
				var element = document.documentElement;
				this.$TOOL.screen(element)
			},
			//搜索
			search(){
				this.searchVisible = true
			},
			//任务
			tasks(){
				this.$refs.tasksRef.open()
			},
			// 头像相关方法
			pickFile() {
				this.$refs.fileInput.click();
			},
			onFileChange(e) {
				const file = e.target.files[0];
				if (!file) return;

				if (!file.type.startsWith('image/')) {
					this.$message.error('请选择图片文件');
					return;
				}
				if (file.size > 5 * 1024 * 1024) {
					this.$message.error('图片大小不能超过5MB');
					return;
				}

				// 销毁旧的cropper
				if (this.cropper) {
					this.cropper.destroy();
					this.cropper = null;
				}

				const reader = new FileReader();
				reader.onload = (event) => {
					this.cropImgSrc = event.target.result;
					this.$nextTick(() => {
						this.initCropper();
					});
				};
				reader.readAsDataURL(file);
			},
			initCropper() {
				const image = this.$refs.cropImage;
				if (!image) return;

				this.cropper = new Cropper(image, {
					aspectRatio: 1,
					viewMode: 1,
					dragMode: 'move',
					autoCropArea: 1,
					restore: false,
					guides: true,
					center: true,
					highlight: false,
					cropBoxMovable: true,
					cropBoxResizable: true,
					toggleDragModeOnDblclick: false,
					preview: document.querySelector('.avatar-preview-circle') || '',
				});
			},
			rePickFile() {
				if (this.cropper) {
					this.cropper.destroy();
					this.cropper = null;
				}
				this.cropImgSrc = "";
				// 重置file input
				if (this.$refs.fileInput) {
					this.$refs.fileInput.value = "";
				}
			},
			onAvatarDialogClosed() {
				if (this.cropper) {
					this.cropper.destroy();
					this.cropper = null;
				}
				this.cropImgSrc = "";
				if (this.$refs.fileInput) {
					this.$refs.fileInput.value = "";
				}
			},
			uploadAvatar() {
				if (!this.cropper) return;

				this.uploading = true;
				// 裁切为固定大小 200x200
				const canvas = this.cropper.getCroppedCanvas({
					width: 200,
					height: 200,
					imageSmoothingEnabled: true,
					imageSmoothingQuality: 'high',
				});

				canvas.toBlob((blob) => {
					if (!blob) {
						this.$message.error('图片裁切失败');
						this.uploading = false;
						return;
					}

					const formData = new FormData();
					formData.append('file', blob, 'avatar.jpg');

					uploadAvatarApi(formData).then(res => {
						if (res.data && res.data.url) {
							this.userAvatar = res.data.url;
							// 更新本地存储的用户信息
							const userInfo = this.$TOOL.data.get("USER_INFO");
							if (userInfo) {
								userInfo.avatar = res.data.url;
								this.$TOOL.data.set("USER_INFO", userInfo);
							}
							this.$message.success('头像修改成功');
							this.avatarDialogVisible = false;
						} else {
							this.$message.error(res.message || '上传失败');
						}
					}).catch(err => {
						this.$message.error('上传失败: ' + (err.message || '未知错误'));
					}).finally(() => {
						this.uploading = false;
					});
				}, 'image/jpeg', 0.9);
			}
		}
	}
</script>

<style scoped>
	.user-bar {display: flex;align-items: center;height: 100%;}
	.user-bar .panel-item {padding: 0 10px;cursor: pointer;height: 100%;display: flex;align-items: center;}
	.user-bar .panel-item i {font-size: 16px;}
	.user-bar .panel-item:hover {background: rgba(0, 0, 0, 0.1);}
	.user-bar .user-avatar {height:49px;display: flex;align-items: center;}
	.user-bar .user-avatar label {display: inline-block;margin-left:5px;font-size: 12px;cursor:pointer;}

	/* 头像修改弹窗 */
	.avatar-dialog-content {min-height: 300px;}
	.avatar-upload-area {
		display: flex; flex-direction: column; align-items: center; justify-content: center;
		min-height: 300px; border: 2px dashed #dcdfe6; border-radius: 8px; cursor: pointer;
		transition: border-color 0.3s;
	}
	.avatar-upload-area:hover {border-color: #409eff;}
	.avatar-upload-area p {margin-top: 8px; color: #909399; font-size: 14px;}
	.avatar-upload-tip {font-size: 12px !important; color: #c0c4cc !important;}

	.avatar-crop-area {display: flex; gap: 20px; align-items: flex-start;}
	.avatar-crop-container {
		flex: 1; max-height: 350px; overflow: hidden;
		background: #f5f7fa; border-radius: 4px;
	}
	.avatar-crop-container img {display: block; max-width: 100%;}

	.avatar-crop-preview {width: 120px; text-align: center;}
	.avatar-crop-preview p {font-size: 13px; color: #909399; margin-bottom: 8px;}
	.avatar-preview-circle {
		width: 100px; height: 100px; border-radius: 50%; overflow: hidden;
		border: 2px solid #e4e7ed; margin: 0 auto;
	}
	.avatar-preview-circle img {width: 100%; height: 100%; object-fit: cover;}
</style>
