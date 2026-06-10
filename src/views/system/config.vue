<template>
  <div class="config-container">
    <el-card class="box-card">
      <template #header>
        <div class="clearfix">
          <span>系统配置</span>
        </div>
      </template>

      <el-tabs v-model="activeTab" type="border-card" @tab-click="handleTabClick">
        <!-- 邮件配置 -->
        <el-tab-pane label="邮件配置" name="email">
          <el-form ref="emailForm" :model="emailForm" label-width="160px" class="config-form">
            <el-form-item label="启用邮件服务">
              <el-switch v-model="emailForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('email.enabled', emailForm.enabled)"></el-switch>
            </el-form-item>

            <el-divider content-position="left">SMTP 服务器配置</el-divider>

            <el-form-item label="SMTP服务器">
              <el-input v-model="emailForm.smtpHost" placeholder="如: smtp.qq.com"></el-input>
            </el-form-item>
            <el-form-item label="SMTP端口">
              <el-input v-model="emailForm.smtpPort" placeholder="如: 587" style="width: 200px;"></el-input>
            </el-form-item>
            <el-form-item label="邮箱账号">
              <el-input v-model="emailForm.username" placeholder="请输入邮箱账号"></el-input>
            </el-form-item>
            <el-form-item label="邮箱密码">
              <el-input v-model="emailForm.password" placeholder="请输入邮箱密码或授权码" show-password></el-input>
              <div class="form-tip">提示：QQ邮箱和163邮箱都需要使用授权码，不是登录密码</div>
            </el-form-item>
            <el-form-item label="发件人地址">
              <el-input v-model="emailForm.from" placeholder="默认发件人邮箱地址"></el-input>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveEmailConfig">保存邮件配置</el-button>
              <el-button type="warning" @click="showTestEmailDialog">测试邮件发送</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- AI配置 -->
        <el-tab-pane label="AI配置" name="ai">
          <el-form ref="aiForm" :model="aiForm" label-width="160px" class="config-form">
            <el-form-item label="启用AI服务">
              <el-switch v-model="aiForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('ai.deepseek.enabled', aiForm.enabled)"></el-switch>
            </el-form-item>

            <el-divider content-position="left">DeepSeek API配置</el-divider>

            <el-form-item label="API Key">
              <el-input v-model="aiForm.apiKey" placeholder="请输入DeepSeek API Key" show-password></el-input>
              <div class="form-tip">前往 <a href="https://platform.deepseek.com/" target="_blank">DeepSeek开放平台</a> 获取API Key</div>
            </el-form-item>
            <el-form-item label="API地址">
              <el-input v-model="aiForm.baseUrl" placeholder="DeepSeek API服务地址"></el-input>
              <div class="form-tip">默认: https://api.deepseek.com</div>
            </el-form-item>
            <el-form-item label="模型名称">
              <el-input v-model="aiForm.model" placeholder="AI模型名称"></el-input>
              <div class="form-tip">默认: deepseek-chat</div>
            </el-form-item>

            <el-divider content-position="left">生成参数</el-divider>

            <el-form-item label="联网搜索">
              <el-switch v-model="aiForm.webSearchEnabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('ai.deepseek.webSearchEnabled', aiForm.webSearchEnabled)"></el-switch>
              <div class="form-tip">启用后AI聊天将先搜索互联网获取最新信息，再结合搜索结果回答问题</div>
            </el-form-item>

            <el-form-item label="搜索API Key" v-if="aiForm.webSearchEnabled">
              <el-input v-model="aiForm.searchApiKey" placeholder="请输入七牛云API Key（必填）" show-password></el-input>
              <div class="form-tip">前往 <a href="https://s.qiniu.com/" target="_blank">七牛云</a> 注册获取API Key（新用户300万Token免费），底层使用百度搜索，中文内容最佳</div>
            </el-form-item>

            <el-form-item label="搜索API地址" v-if="aiForm.webSearchEnabled">
              <el-input v-model="aiForm.searchBaseUrl" placeholder="https://api.qnaigc.com/v1"></el-input>
              <div class="form-tip">七牛云百度搜索API地址，默认无需修改</div>
            </el-form-item>

            <el-form-item label="温度参数">
              <el-slider v-model="aiForm.temperature" :min="0" :max="1" :step="0.1" show-stops></el-slider>
              <div class="form-tip">控制生成文本的随机性，值越低越确定，值越高越随机。默认: 0.7</div>
            </el-form-item>
            <el-form-item label="最大Token数">
              <el-input-number v-model="aiForm.maxTokens" :min="100" :max="8192" :step="100"></el-input-number>
              <div class="form-tip">单次回复的最大Token数量，默认: 2048</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveAiConfig">保存AI配置</el-button>
            </el-form-item>
          </el-form>

          <el-divider content-position="left">千问(Qwen) API配置</el-divider>

          <el-form ref="qwenForm" :model="qwenForm" label-width="160px" class="config-form">
            <el-form-item label="启用千问服务">
              <el-switch v-model="qwenForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('ai.qwen.enabled', qwenForm.enabled)"></el-switch>
              <div class="form-tip">千问原生支持联网搜索，只需开启"联网搜索"开关即可，无需额外搜索API</div>
            </el-form-item>

            <el-form-item label="API Key" v-if="qwenForm.enabled">
              <el-input v-model="qwenForm.apiKey" placeholder="请输入阿里云百炼API Key" show-password></el-input>
              <div class="form-tip">前往 <a href="https://bailian.console.aliyun.com/" target="_blank">阿里云百炼</a> 获取API Key（新用户7000万+ Token免费额度）</div>
            </el-form-item>
            <el-form-item label="API地址" v-if="qwenForm.enabled">
              <el-input v-model="qwenForm.baseUrl" placeholder="千问API服务地址"></el-input>
              <div class="form-tip">默认: https://dashscope.aliyuncs.com/compatible-mode/v1（兼容OpenAI格式）</div>
            </el-form-item>
            <el-form-item label="模型名称" v-if="qwenForm.enabled">
              <el-input v-model="qwenForm.model" placeholder="千问模型名称"></el-input>
              <div class="form-tip">可选: qwen-plus（推荐）、qwen-turbo（快速）、qwen-max（最强）</div>
            </el-form-item>

            <el-divider content-position="left" v-if="qwenForm.enabled">千问联网搜索</el-divider>

            <el-form-item label="联网搜索" v-if="qwenForm.enabled">
              <el-switch v-model="qwenForm.webSearchEnabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('ai.qwen.webSearchEnabled', qwenForm.webSearchEnabled)"></el-switch>
              <div class="form-tip">千问原生联网搜索（enable_search），无需额外搜索API，开箱即用</div>
            </el-form-item>

            <el-divider content-position="left" v-if="qwenForm.enabled">生成参数</el-divider>

            <el-form-item label="温度参数" v-if="qwenForm.enabled">
              <el-slider v-model="qwenForm.temperature" :min="0" :max="1" :step="0.1" show-stops></el-slider>
              <div class="form-tip">控制生成文本的随机性，值越低越确定，值越高越随机。默认: 0.7</div>
            </el-form-item>
            <el-form-item label="最大Token数" v-if="qwenForm.enabled">
              <el-input-number v-model="qwenForm.maxTokens" :min="100" :max="8192" :step="100"></el-input-number>
              <div class="form-tip">单次回复的最大Token数量，默认: 2048</div>
            </el-form-item>

            <el-form-item v-if="qwenForm.enabled">
              <el-button type="primary" @click="saveQwenConfig">保存千问配置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 天气配置 -->
        <el-tab-pane label="天气配置" name="weather">
          <el-form ref="weatherForm" :model="weatherForm" label-width="160px" class="config-form">
            <el-form-item label="启用天气服务">
              <el-switch v-model="weatherForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('weather.seniverse.enabled', weatherForm.enabled)"></el-switch>
            </el-form-item>

            <el-divider content-position="left">心知天气API配置</el-divider>

            <el-form-item label="API地址">
              <el-input v-model="weatherForm.apiUrl" placeholder="心知天气API服务地址"></el-input>
              <div class="form-tip">默认: https://api.seniverse.com</div>
            </el-form-item>
            <el-form-item label="API Key">
              <el-input v-model="weatherForm.apiKey" placeholder="请输入心知天气 API Key" show-password></el-input>
              <div class="form-tip">前往 <a href="https://www.seniverse.com/" target="_blank">心知天气开放平台</a> 获取API Key</div>
            </el-form-item>
            <el-form-item label="默认城市">
              <el-input v-model="weatherForm.city" placeholder="如：西安、北京、上海"></el-input>
              <div class="form-tip">心知天气支持的城市名称，用于控制台天气预报显示</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveWeatherConfig">保存天气配置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 登录页面配置 -->
        <el-tab-pane label="登录页面" name="login">
          <el-form ref="loginForm" :model="loginForm" label-width="160px" class="config-form">
            <el-form-item label="自定义背景图">
              <el-switch v-model="loginForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('login.background.enabled', loginForm.enabled)"></el-switch>
              <div class="form-tip">启用后登录页面将显示自定义背景图片</div>
            </el-form-item>

            <el-divider content-position="left">背景图片设置</el-divider>

            <el-form-item label="上传背景图" v-if="loginForm.enabled">
              <el-upload
                class="background-uploader"
                drag
                action=""
                :http-request="handleBackgroundUpload"
                :before-upload="beforeImageUpload"
                :show-file-list="false"
                accept=".jpg,.jpeg,.png"
              >
                <el-icon class="el-icon--upload"><upload-filled /></el-icon>
                <div class="el-upload__text">将图片拖到此处，或<em>点击上传</em></div>
                <template #tip>
                  <div class="el-upload__tip">支持 JPG/PNG 格式，推荐分辨率 1920x1080</div>
                </template>
              </el-upload>
            </el-form-item>

            <el-form-item label="图片URL" v-if="loginForm.enabled">
              <el-input v-model="loginForm.imageUrl" placeholder="输入外部图片链接地址"></el-input>
              <div class="form-tip">可直接输入外部图片URL，或通过上方上传区域上传图片</div>
            </el-form-item>

            <el-form-item label="图片预览" v-if="loginForm.enabled && loginForm.imageUrl">
              <div class="image-preview">
                <el-image :src="loginForm.imageUrl" fit="cover" style="width: 400px; height: 225px; border-radius: 4px;">
                  <template #error>
                    <div class="image-error">图片加载失败</div>
                  </template>
                </el-image>
              </div>
            </el-form-item>

            <el-form-item v-if="loginForm.enabled">
              <el-button type="primary" @click="saveLoginConfig">保存登录页面配置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 定时任务配置 -->
        <el-tab-pane label="定时任务" name="scheduledTask">
          <el-form ref="taskForm" :model="taskForm" label-width="160px" class="config-form">
            <el-form-item label="启用定时任务">
              <el-switch v-model="taskForm.enabled" active-text="启用" inactive-text="禁用" @change="handleTaskEnabledChange" />
            </el-form-item>

            <el-divider content-position="left">邮件内容设置</el-divider>

            <el-form-item label="包含天气信息">
              <el-switch v-model="taskForm.includeWeather" active-text="是" inactive-text="否" />
              <span class="form-tip">勾选后邮件中将包含当日天气和未来天气预报</span>
            </el-form-item>

            <el-form-item label="包含事务信息">
              <el-switch v-model="taskForm.includeEvents" active-text="是" inactive-text="否" />
              <span class="form-tip">勾选后邮件中将包含待处理的事务列表</span>
            </el-form-item>

            <el-form-item v-if="taskForm.includeEvents" label="事务状态筛选">
              <el-checkbox-group v-model="taskForm.eventStatusFilterList">
                <el-checkbox label="PENDING">待处理</el-checkbox>
                <el-checkbox label="IN_PROGRESS">进行中</el-checkbox>
                <el-checkbox label="OVERDUE">已逾期</el-checkbox>
                <el-checkbox label="COMPLETED">已完成</el-checkbox>
                <el-checkbox label="CANCELLED">已取消</el-checkbox>
              </el-checkbox-group>
              <span class="form-tip">选择需要在邮件中展示的事务状态类型</span>
            </el-form-item>

            <el-divider content-position="left">邮件设置</el-divider>

            <el-form-item label="收件人邮箱">
              <el-input
                v-model="taskForm.recipientEmail"
                type="textarea"
                :rows="2"
                placeholder="请输入收件人邮箱，多个邮箱用逗号分隔"
              />
            </el-form-item>

            <el-form-item label="邮件主题">
              <el-input v-model="taskForm.emailSubject" placeholder="请输入邮件主题" maxlength="100" show-word-limit />
            </el-form-item>

            <el-divider content-position="left">发送频率设置</el-divider>

            <el-form-item label="间隔类型">
              <el-radio-group v-model="taskForm.intervalType">
                <el-radio-button label="CRON">Cron表达式</el-radio-button>
                <el-radio-button label="FIXED_RATE">固定分钟间隔</el-radio-button>
              </el-radio-group>
            </el-form-item>

            <el-form-item v-if="taskForm.intervalType === 'CRON'" label="Cron表达式">
              <el-input v-model="taskForm.cronExpression" placeholder="请输入Cron表达式，如 0 0 8 * * ?">
                <template #append>
                  <el-popover placement="bottom" width="360" trigger="click">
                    <div class="cron-presets">
                      <el-button size="small" @click="setCron('0 0 8 * * ?')">每天早上8点</el-button>
                      <el-button size="small" @click="setCron('0 0 12 * * ?')">每天中午12点</el-button>
                      <el-button size="small" @click="setCron('0 0 18 * * ?')">每天晚上6点</el-button>
                      <el-button size="small" @click="setCron('0 0 8 ? * MON')">每周一早8点</el-button>
                      <el-button size="small" @click="setCron('0 0 8 ? * MON,THU')">周一/四早8点</el-button>
                      <el-button size="small" @click="setCron('0 30 8 * * ?')">每天8:30</el-button>
                    </div>
                    <template #reference>
                      <el-button size="small">快捷设置</el-button>
                    </template>
                  </el-popover>
                </template>
              </el-input>
              <span class="form-tip">
                Cron格式: 秒 分 时 日 月 周 &nbsp;
                <el-link type="primary" href="https://cron.qqe2.com/" target="_blank">在线Cron生成器</el-link>
              </span>
            </el-form-item>

            <el-form-item v-if="taskForm.intervalType === 'FIXED_RATE'" label="执行间隔">
              <el-input-number v-model="taskForm.intervalValue" :min="1" :max="1440" :step="5" />
              <span class="form-tip" style="margin-left: 8px;">分钟（最大1440分钟=24小时）</span>
            </el-form-item>

            <el-divider />
            <el-form-item>
              <el-button type="primary" @click="saveTaskConfig">保存配置</el-button>
              <el-button type="success" :loading="triggerLoading" @click="triggerNow">手动执行</el-button>
              <el-button type="info" @click="showTaskLogs">执行日志</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 书签设置 -->
        <el-tab-pane label="书签设置" name="bookmarkSetting">
          <el-form :model="bookmarkSettingForm" label-width="200px" class="config-form">
            <el-form-item label="可用性检测间隔（小时）">
              <el-input-number v-model="bookmarkSettingForm.checkIntervalHours" :min="1" :max="168" :step="1" />
              <span class="form-tip">定时检测书签可用性的时间间隔，范围1-168小时</span>
            </el-form-item>

            <el-form-item label="批量检测并发数">
              <el-input-number v-model="bookmarkSettingForm.maxConcurrentChecks" :min="1" :max="50" :step="5" />
              <span class="form-tip">批量检测时同时检测的书签数量，范围1-50</span>
            </el-form-item>

            <el-form-item label="AI分析启用">
              <el-switch v-model="bookmarkSettingForm.aiAnalysisEnabled" />
              <span class="form-tip">导入书签时是否自动调用AI进行分析</span>
            </el-form-item>

            <el-form-item label="AI缓存启用">
              <el-switch v-model="bookmarkSettingForm.aiCacheEnabled" />
              <span class="form-tip">对相同URL的书签缓存AI分析结果，减少API调用</span>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="handleSaveBookmarkSettings">保存设置</el-button>
              <el-button @click="handleResetBookmarkSettings">重置</el-button>
            </el-form-item>
          </el-form>

          <el-divider />

          <div class="cache-info config-form">
            <h3>AI缓存信息</h3>
            <el-row :gutter="20">
              <el-col :span="8">
                <el-statistic title="缓存条目数" :value="bookmarkCacheInfo.cacheSize" />
              </el-col>
              <el-col :span="8">
                <el-statistic title="缓存命中率" :value="bookmarkCacheInfo.hitRate" suffix="%" />
              </el-col>
              <el-col :span="8">
                <el-button type="warning" @click="handleClearBookmarkCache">清空缓存</el-button>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>

        <!-- 语音识别配置 -->
        <el-tab-pane label="语音识别" name="asr">
          <el-form :model="asrForm" label-width="160px" class="config-form">
            <el-form-item label="启用语音识别">
              <el-switch v-model="asrForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('asr.enabled', asrForm.enabled)"></el-switch>
              <div class="form-tip">启用后，浏览器不支持Web Speech API时将使用阿里云语音识别服务作为降级方案</div>
            </el-form-item>

            <el-divider content-position="left">语音识别模式</el-divider>

            <el-form-item label="Web Speech API">
              <el-switch v-model="asrForm.webSpeechApi" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('asr.webSpeechApi', asrForm.webSpeechApi)"></el-switch>
              <div class="form-tip">浏览器内置语音识别，实时转文字，体验最佳。<span style="color: #e6a23c; font-weight: 500;">注意：依赖Google服务器，国内网络通常无法使用</span>。关闭后将使用阿里云ASR后端识别</div>
            </el-form-item>

            <el-divider content-position="left">阿里云DashScope语音识别配置</el-divider>

            <el-form-item label="API Key">
              <el-input v-model="asrForm.apiKey" placeholder="请输入阿里云百炼平台API Key" show-password></el-input>
              <div class="form-tip">与千问共用同一API Key，未填写时自动使用千问API Key。前往 <a href="https://bailian.console.aliyun.com/" target="_blank">阿里云百炼平台</a> 获取</div>
            </el-form-item>
            <el-form-item label="API地址">
              <el-input v-model="asrForm.baseUrl" placeholder="语音识别API服务地址"></el-input>
              <div class="form-tip">默认: https://dashscope.aliyuncs.com/compatible-mode/v1（兼容OpenAI格式）</div>
            </el-form-item>
            <el-form-item label="识别模型">
              <el-select v-model="asrForm.model" placeholder="选择语音识别模型" style="width: 300px;">
                <el-option label="paraformer-v2（推荐，中文最优）" value="paraformer-v2" />
                <el-option label="paraformer-v1" value="paraformer-v1" />
                <el-option label="sensevoice-v1（多语言）" value="sensevoice-v1" />
              </el-select>
              <div class="form-tip">推荐使用paraformer-v2，中文识别准确率最高</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveAsrConfig">保存语音识别配置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 七牛云OSS配置 -->
        <el-tab-pane label="七牛云OSS" name="oss">
          <el-form :model="ossForm" label-width="160px" class="config-form">
            <el-form-item label="启用七牛云OSS">
              <el-switch v-model="ossForm.enabled" active-text="启用" inactive-text="禁用" @change="handleSwitchChange('oss.qiniu.enabled', ossForm.enabled)"></el-switch>
              <div class="form-tip">启用后文件上传将使用七牛云对象存储服务</div>
            </el-form-item>

            <el-divider content-position="left">七牛云存储配置</el-divider>

            <el-form-item label="AccessKey">
              <el-input v-model="ossForm.accessKey" placeholder="请输入七牛云 AccessKey"></el-input>
              <div class="form-tip">前往 <a href="https://portal.qiniu.com/user/key" target="_blank">七牛云密钥管理</a> 获取 AccessKey</div>
            </el-form-item>
            <el-form-item label="SecretKey">
              <el-input v-model="ossForm.secretKey" placeholder="请输入七牛云 SecretKey" show-password></el-input>
              <div class="form-tip">七牛云 SecretKey，请妥善保管</div>
            </el-form-item>
            <el-form-item label="存储空间(Bucket)">
              <el-input v-model="ossForm.bucket" placeholder="请输入存储空间名称"></el-input>
              <div class="form-tip">七牛云存储空间名称（Bucket）</div>
            </el-form-item>
            <el-form-item label="访问域名">
              <el-input v-model="ossForm.domain" placeholder="如 https://cdn.example.com"></el-input>
              <div class="form-tip">文件访问的CDN域名，需包含协议前缀（如 https://）</div>
            </el-form-item>
            <el-form-item label="私有空间">
              <el-switch v-model="ossForm.isPrivate" active-text="私有" inactive-text="公开" @change="handleSwitchChange('oss.qiniu.private', ossForm.isPrivate)"></el-switch>
              <div class="form-tip">私有空间访问需要签名，公开空间可直接访问。建议图片类存储设为公开空间</div>
            </el-form-item>
            <el-form-item label="总容量(MB)">
              <el-input-number v-model="ossForm.totalSpaceMB" :min="1" :max="1048576" :step="256"></el-input-number>
              <div class="form-tip">存储空间总容量限制，单位MB，默认1024MB（1GB）</div>
            </el-form-item>

            <el-form-item>
              <el-button type="primary" @click="saveOssConfig">保存OSS配置</el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <!-- 系统信息 -->
        <el-tab-pane label="系统信息" name="systemInfo">
          <div v-loading="systemInfoLoading" class="system-info-container">
            <div class="system-info-grid">
              <el-card class="info-card">
                <div class="info-card-header">
                  <el-icon class="info-card-icon"><component :is="componentMap.computer" /></el-icon>
                  <span class="info-card-title">运行环境</span>
                </div>
                <div class="info-content">
                  <div class="info-row">
                    <span class="info-label">应用名称</span>
                    <span class="info-value">{{ systemInfo.appName || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Spring Boot</span>
                    <span class="info-value">{{ systemInfo.springBootVersion || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">Java 版本</span>
                    <span class="info-value">{{ systemInfo.javaVersion || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">JVM 名称</span>
                    <span class="info-value">{{ systemInfo.jvmName || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">操作系统</span>
                    <span class="info-value">{{ systemInfo.osName || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">系统架构</span>
                    <span class="info-value">{{ systemInfo.osArch || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">CPU 核数</span>
                    <span class="info-value">{{ systemInfo.availableProcessors || '-' }}</span>
                  </div>
                </div>
              </el-card>

              <el-card class="info-card">
                <div class="info-card-header">
                  <el-icon class="info-card-icon"><component :is="componentMap.memoryStick" /></el-icon>
                  <span class="info-card-title">JVM 内存</span>
                </div>
                <div class="info-content">
                  <div class="info-row">
                    <span class="info-label">最大内存</span>
                    <span class="info-value">{{ systemInfo.maxMemory || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">已用内存</span>
                    <span class="info-value">{{ systemInfo.usedMemory || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">空闲内存</span>
                    <span class="info-value">{{ systemInfo.freeMemory || '-' }}</span>
                  </div>
                  <div class="info-row progress-row">
                    <span class="info-label">内存使用率</span>
                    <div class="progress-container">
                      <el-progress :percentage="systemInfo.memoryUsagePercent || 0" :color="getProgressColor(systemInfo.memoryUsagePercent)" :stroke-width="10" :show-text="false" />
                      <span class="progress-text">{{ systemInfo.memoryUsagePercent || 0 }}%</span>
                    </div>
                  </div>
                  <div class="info-row">
                    <span class="info-label">运行时间</span>
                    <span class="info-value">{{ systemInfo.jvmUptime || '-' }}</span>
                  </div>
                </div>
              </el-card>

              <el-card class="info-card">
                <div class="info-card-header">
                  <el-icon class="info-card-icon"><component :is="componentMap.hardDrive" /></el-icon>
                  <span class="info-card-title">磁盘空间</span>
                </div>
                <div class="info-content">
                  <div class="info-row">
                    <span class="info-label">总空间</span>
                    <span class="info-value">{{ systemInfo.diskTotal || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">已用空间</span>
                    <span class="info-value">{{ systemInfo.diskUsed || '-' }}</span>
                  </div>
                  <div class="info-row">
                    <span class="info-label">可用空间</span>
                    <span class="info-value">{{ systemInfo.diskFree || '-' }}</span>
                  </div>
                  <div class="info-row progress-row">
                    <span class="info-label">磁盘使用率</span>
                    <div class="progress-container">
                      <el-progress :percentage="systemInfo.diskUsagePercent || 0" :color="getProgressColor(systemInfo.diskUsagePercent)" :stroke-width="10" :show-text="false" />
                      <span class="progress-text">{{ systemInfo.diskUsagePercent || 0 }}%</span>
                    </div>
                  </div>
                </div>
              </el-card>

              <el-card class="info-card">
                <div class="info-card-header">
                  <el-icon class="info-card-icon"><component :is="componentMap.database" /></el-icon>
                  <span class="info-card-title">数据库</span>
                </div>
                <div class="info-content">
                  <div class="info-row">
                    <span class="info-label">数据库版本</span>
                    <span class="info-value">{{ systemInfo.databaseVersion || '-' }}</span>
                  </div>
                  <div class="info-row placeholder"></div>
                  <div class="info-row placeholder"></div>
                  <div class="info-row placeholder"></div>
                </div>
              </el-card>
            </div>
            <div class="refresh-button">
              <el-button type="primary" size="small" @click="loadSystemInfo"><el-icon><component :is="componentMap.refresh" /></el-icon> 刷新</el-button>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>

    <el-dialog title="测试邮件发送" v-model="testEmailDialogVisible" width="400px">
      <el-form :model="testEmailForm" label-width="100px">
        <el-form-item label="收件人邮箱">
          <el-input v-model="testEmailForm.to" placeholder="请输入收件人邮箱地址"></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="testEmailDialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="testEmailLoading" @click="sendTestEmail">发送</el-button>
        </span>
      </template>
    </el-dialog>

    <el-dialog title="执行日志" v-model="taskLogDialogVisible" width="700px">
      <el-table :data="taskLogs" border stripe max-height="400">
        <el-table-column prop="executeTime" label="执行时间" width="170" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'SUCCESS' ? 'success' : 'danger'" size="small">
              {{ scope.row.status === 'SUCCESS' ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="errorMessage" label="错误信息" show-overflow-tooltip />
      </el-table>
      <template #footer>
        <el-button @click="taskLogDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ElMessage, ElMessageBox } from 'element-plus'
import { UploadFilled, Monitor, Memo, HardDrive, Coin, Refresh } from '@element-plus/icons-vue'
import {
  getAllConfigs,
  updateConfig,
  batchUpdateConfigs,
  testEmailSend
} from '@/api/systemConfig'
import {
  getScheduledTaskConfig,
  saveScheduledTaskConfig,
  triggerScheduledTask,
  getScheduledTaskLogs
} from '@/api/scheduledTask'
import {
  getBookmarkSettings,
  saveBookmarkSettings,
  getCacheInfo,
  clearCache
} from '@/api/bookmark'
import request from '@/api/request'

export default {
  name: 'SystemConfig',
  components: { UploadFilled, Monitor, Memo, HardDrive, Coin, Refresh },
  created() {
    this.loadAllConfigs()
  },
  data() {
    return {
      activeTab: 'email',
      configs: [],
      emailForm: {
        enabled: false,
        smtpHost: '',
        smtpPort: '587',
        username: '',
        password: '',
        from: ''
      },
      aiForm: {
        enabled: false,
        apiKey: '',
        baseUrl: 'https://api.deepseek.com',
        model: 'deepseek-chat',
        temperature: 0.7,
        maxTokens: 2048,
        webSearchEnabled: false,
        searchApiKey: '',
        searchBaseUrl: 'https://api.qnaigc.com/v1'
      },
      qwenForm: {
        enabled: false,
        apiKey: '',
        baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        model: 'qwen-plus',
        temperature: 0.7,
        maxTokens: 2048,
        webSearchEnabled: false
      },
      weatherForm: {
        enabled: true,
        apiUrl: 'https://api.seniverse.com',
        apiKey: '',
        city: '西安'
      },
      loginForm: {
        enabled: false,
        imageUrl: ''
      },
      testEmailDialogVisible: false,
      testEmailLoading: false,
      testEmailForm: {
        to: ''
      },
      taskForm: {
        enabled: false,
        includeWeather: true,
        includeEvents: true,
        eventStatusFilterList: ['PENDING', 'IN_PROGRESS', 'OVERDUE'],
        intervalType: 'CRON',
        cronExpression: '0 0 8 * * ?',
        intervalValue: null,
        recipientEmail: '',
        emailSubject: '【每日推送】您的日程与天气'
      },
      triggerLoading: false,
      taskLogDialogVisible: false,
      taskLogs: [],
      bookmarkSettingForm: {
        checkIntervalHours: 24,
        maxConcurrentChecks: 20,
        aiAnalysisEnabled: true,
        aiCacheEnabled: true
      },
      bookmarkCacheInfo: {
        cacheSize: 0,
        hitRate: 0
      },
      asrForm: {
        enabled: false,
        webSpeechApi: false,
        apiKey: '',
        baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
        model: 'qwen3-asr-flash'
      },
      ossForm: {
        enabled: false,
        accessKey: '',
        secretKey: '',
        bucket: '',
        domain: '',
        isPrivate: true,
        totalSpaceMB: 1024
      },
      systemInfo: {},
      systemInfoLoading: false,
      componentMap: {
        computer: 'Monitor',
        memoryStick: 'Memo',
        hardDrive: 'HardDrive',
        database: 'Coin',
        refresh: 'Refresh'
      }
    }
  },
  methods: {
    loadAllConfigs() {
      getAllConfigs().then(response => {
        this.configs = response.data || []
        this.parseConfigs()
      }).catch(error => {
        ElMessage.error('加载配置失败: ' + error.message)
      })
    },

    parseConfigs() {
      // 解析邮件配置
      const emailConfigs = this.configs.filter(c => c.configType === 'email')
      emailConfigs.forEach(config => {
        switch (config.configKey) {
          case 'email.enabled':
            this.emailForm.enabled = config.configValue === 'true'
            break
          case 'email.smtp.host':
            this.emailForm.smtpHost = config.configValue
            break
          case 'email.smtp.port':
            this.emailForm.smtpPort = config.configValue
            break
          case 'email.username':
            this.emailForm.username = config.configValue
            break
          case 'email.password':
            this.emailForm.password = config.configValue
            break
          case 'email.from':
            this.emailForm.from = config.configValue
            break
        }
      })

      // 解析AI配置
      const aiConfigs = this.configs.filter(c => c.configType === 'ai')
      aiConfigs.forEach(config => {
        switch (config.configKey) {
          case 'ai.deepseek.enabled':
            this.aiForm.enabled = config.configValue === 'true'
            break
          case 'ai.deepseek.apiKey':
            this.aiForm.apiKey = config.configValue
            break
          case 'ai.deepseek.baseUrl':
            this.aiForm.baseUrl = config.configValue
            break
          case 'ai.deepseek.model':
            this.aiForm.model = config.configValue
            break
          case 'ai.deepseek.temperature':
            this.aiForm.temperature = parseFloat(config.configValue) || 0.7
            break
          case 'ai.deepseek.maxTokens':
            this.aiForm.maxTokens = parseInt(config.configValue) || 2048
            break
          case 'ai.deepseek.webSearchEnabled':
            this.aiForm.webSearchEnabled = config.configValue === 'true'
            break
          case 'ai.deepseek.searchApiKey':
            this.aiForm.searchApiKey = config.configValue
            break
          case 'ai.deepseek.searchBaseUrl':
            this.aiForm.searchBaseUrl = config.configValue
            break
          case 'ai.qwen.enabled':
            this.qwenForm.enabled = config.configValue === 'true'
            break
          case 'ai.qwen.apiKey':
            this.qwenForm.apiKey = config.configValue
            break
          case 'ai.qwen.baseUrl':
            this.qwenForm.baseUrl = config.configValue
            break
          case 'ai.qwen.model':
            this.qwenForm.model = config.configValue
            break
          case 'ai.qwen.temperature':
            this.qwenForm.temperature = parseFloat(config.configValue) || 0.7
            break
          case 'ai.qwen.maxTokens':
            this.qwenForm.maxTokens = parseInt(config.configValue) || 2048
            break
          case 'ai.qwen.webSearchEnabled':
            this.qwenForm.webSearchEnabled = config.configValue === 'true'
            break
        }
      })

      // 解析天气配置
      const weatherConfigs = this.configs.filter(c => c.configType === 'weather')
      weatherConfigs.forEach(config => {
        switch (config.configKey) {
          case 'weather.seniverse.enabled':
            this.weatherForm.enabled = config.configValue === 'true'
            break
          case 'weather.seniverse.apiUrl':
            this.weatherForm.apiUrl = config.configValue || 'https://api.seniverse.com'
            break
          case 'weather.seniverse.apiKey':
            this.weatherForm.apiKey = config.configValue
            break
          case 'weather.seniverse.city':
            this.weatherForm.city = config.configValue || '西安'
            break
        }
      })

      // 解析登录页面配置
      const loginConfigs = this.configs.filter(c => c.configType === 'login' || c.configKey.startsWith('login.'))
      loginConfigs.forEach(config => {
        switch (config.configKey) {
          case 'login.background.enabled':
            this.loginForm.enabled = config.configValue === 'true'
            break
          case 'login.background.image':
            this.loginForm.imageUrl = config.configValue
            break
        }
      })

      // 解析语音识别配置
      const asrConfigs = this.configs.filter(c => c.configType === 'asr' || c.configKey.startsWith('asr.'))
      asrConfigs.forEach(config => {
        switch (config.configKey) {
          case 'asr.enabled':
            this.asrForm.enabled = config.configValue === 'true'
            break
          case 'asr.webSpeechApi':
            this.asrForm.webSpeechApi = config.configValue === 'true'
            break
          case 'asr.apiKey':
            this.asrForm.apiKey = config.configValue
            break
          case 'asr.baseUrl':
            this.asrForm.baseUrl = config.configValue || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
            break
          case 'asr.model':
            this.asrForm.model = config.configValue || 'paraformer-v2'
            break
        }
      })

      // 解析OSS配置
      const ossConfigs = this.configs.filter(c => c.configType === 'oss' || c.configKey.startsWith('oss.'))
      ossConfigs.forEach(config => {
        switch (config.configKey) {
          case 'oss.qiniu.enabled':
            this.ossForm.enabled = config.configValue === 'true'
            break
          case 'oss.qiniu.accessKey':
            this.ossForm.accessKey = config.configValue
            break
          case 'oss.qiniu.secretKey':
            this.ossForm.secretKey = config.configValue
            break
          case 'oss.qiniu.bucket':
            this.ossForm.bucket = config.configValue
            break
          case 'oss.qiniu.domain':
            this.ossForm.domain = config.configValue
            break
          case 'oss.qiniu.private':
            this.ossForm.isPrivate = config.configValue === 'true'
            break
          case 'oss.qiniu.totalSpaceMB':
            this.ossForm.totalSpaceMB = parseInt(config.configValue) || 1024
            break
        }
      })
    },

    handleSwitchChange(key, value) {
      const configValue = value ? 'true' : 'false'
      updateConfig(key, configValue).then(response => {
        const data = response.data || response
        if (data.code === 200) {
          ElMessage.success('配置已更新')
        }
      }).catch(() => {
        ElMessage.error('配置更新失败')
      })
    },

    saveEmailConfig() {
      const configs = [
        { configKey: 'email.enabled', configValue: this.emailForm.enabled ? 'true' : 'false' },
        { configKey: 'email.smtp.host', configValue: this.emailForm.smtpHost },
        { configKey: 'email.smtp.port', configValue: this.emailForm.smtpPort },
        { configKey: 'email.username', configValue: this.emailForm.username },
        { configKey: 'email.password', configValue: this.emailForm.password },
        { configKey: 'email.from', configValue: this.emailForm.from }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('邮件配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('邮件配置保存失败')
      })
    },

    saveAiConfig() {
      const configs = [
        { configKey: 'ai.deepseek.enabled', configValue: this.aiForm.enabled ? 'true' : 'false' },
        { configKey: 'ai.deepseek.apiKey', configValue: this.aiForm.apiKey },
        { configKey: 'ai.deepseek.baseUrl', configValue: this.aiForm.baseUrl },
        { configKey: 'ai.deepseek.model', configValue: this.aiForm.model },
        { configKey: 'ai.deepseek.temperature', configValue: String(this.aiForm.temperature) },
        { configKey: 'ai.deepseek.maxTokens', configValue: String(this.aiForm.maxTokens) },
        { configKey: 'ai.deepseek.webSearchEnabled', configValue: this.aiForm.webSearchEnabled ? 'true' : 'false' },
        { configKey: 'ai.deepseek.searchApiKey', configValue: this.aiForm.searchApiKey },
        { configKey: 'ai.deepseek.searchBaseUrl', configValue: this.aiForm.searchBaseUrl }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('DeepSeek配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('DeepSeek配置保存失败')
      })
    },

    saveQwenConfig() {
      const configs = [
        { configKey: 'ai.qwen.enabled', configValue: this.qwenForm.enabled ? 'true' : 'false' },
        { configKey: 'ai.qwen.apiKey', configValue: this.qwenForm.apiKey },
        { configKey: 'ai.qwen.baseUrl', configValue: this.qwenForm.baseUrl },
        { configKey: 'ai.qwen.model', configValue: this.qwenForm.model },
        { configKey: 'ai.qwen.temperature', configValue: String(this.qwenForm.temperature) },
        { configKey: 'ai.qwen.maxTokens', configValue: String(this.qwenForm.maxTokens) },
        { configKey: 'ai.qwen.webSearchEnabled', configValue: this.qwenForm.webSearchEnabled ? 'true' : 'false' }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('千问配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('千问配置保存失败')
      })
    },

    saveWeatherConfig() {
      const configs = [
        { configKey: 'weather.seniverse.enabled', configValue: this.weatherForm.enabled ? 'true' : 'false' },
        { configKey: 'weather.seniverse.apiUrl', configValue: this.weatherForm.apiUrl },
        { configKey: 'weather.seniverse.apiKey', configValue: this.weatherForm.apiKey },
        { configKey: 'weather.seniverse.city', configValue: this.weatherForm.city }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('天气配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('天气配置保存失败')
      })
    },

    saveLoginConfig() {
      const configs = [
        { configKey: 'login.background.enabled', configValue: this.loginForm.enabled ? 'true' : 'false' },
        { configKey: 'login.background.image', configValue: this.loginForm.imageUrl }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('登录页面配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('登录页面配置保存失败')
      })
    },

    saveAsrConfig() {
      const configs = [
        { configKey: 'asr.enabled', configValue: this.asrForm.enabled ? 'true' : 'false' },
        { configKey: 'asr.webSpeechApi', configValue: this.asrForm.webSpeechApi ? 'true' : 'false' },
        { configKey: 'asr.apiKey', configValue: this.asrForm.apiKey },
        { configKey: 'asr.baseUrl', configValue: this.asrForm.baseUrl },
        { configKey: 'asr.model', configValue: this.asrForm.model }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('语音识别配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('语音识别配置保存失败')
      })
    },

    saveOssConfig() {
      const configs = [
        { configKey: 'oss.qiniu.enabled', configValue: this.ossForm.enabled ? 'true' : 'false' },
        { configKey: 'oss.qiniu.accessKey', configValue: this.ossForm.accessKey },
        { configKey: 'oss.qiniu.secretKey', configValue: this.ossForm.secretKey },
        { configKey: 'oss.qiniu.bucket', configValue: this.ossForm.bucket },
        { configKey: 'oss.qiniu.domain', configValue: this.ossForm.domain },
        { configKey: 'oss.qiniu.private', configValue: this.ossForm.isPrivate ? 'true' : 'false' },
        { configKey: 'oss.qiniu.totalSpaceMB', configValue: String(this.ossForm.totalSpaceMB) }
      ]
      batchUpdateConfigs(configs).then(() => {
        ElMessage.success('OSS配置保存成功')
        this.loadAllConfigs()
      }).catch(() => {
        ElMessage.error('OSS配置保存失败')
      })
    },

    beforeImageUpload(file) {
      const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png'
      const isLt5M = file.size / 1024 / 1024 < 5
      if (!isJpgOrPng) {
        ElMessage.error('只能上传 JPG/PNG 格式的图片!')
        return false
      }
      if (!isLt5M) {
        ElMessage.error('图片大小不能超过 5MB!')
        return false
      }
      return true
    },

    handleBackgroundUpload(param) {
      const formData = new FormData()
      formData.append('file', param.file)
      request({
        url: '/api/system/config/login/upload-background',
        method: 'post',
        data: formData
      }).then(response => {
        const data = response.data || response
        if (data && data.url) {
          this.loginForm.imageUrl = data.url
          ElMessage.success('背景图片上传成功')
        } else if (typeof data === 'string') {
          this.loginForm.imageUrl = data
          ElMessage.success('背景图片上传成功')
        } else {
          ElMessage.error('上传返回数据格式异常')
        }
      }).catch((err) => {
        ElMessage.error('背景图片上传失败: ' + (err.message || '未知错误'))
      })
    },

    handleTabClick(tab) {
      if (tab.paneName === 'scheduledTask') {
        this.loadTaskConfig()
      } else if (tab.paneName === 'bookmarkSetting') {
        this.fetchBookmarkSettings()
        this.fetchBookmarkCacheInfo()
      } else if (tab.paneName === 'systemInfo') {
        this.loadSystemInfo()
      }
    },

    showTestEmailDialog() {
      this.testEmailForm.to = ''
      this.testEmailDialogVisible = true
    },

    sendTestEmail() {
      if (!this.testEmailForm.to) {
        ElMessage.warning('请输入收件人邮箱地址')
        return
      }
      this.testEmailLoading = true
      testEmailSend(this.testEmailForm.to).then(() => {
        ElMessage.success('测试邮件发送成功，请检查收件箱')
        this.testEmailDialogVisible = false
      }).catch(() => {
        ElMessage.error('测试邮件发送失败，请检查邮件配置')
      }).finally(() => {
        this.testEmailLoading = false
      })
    },

    // ========== 定时任务相关方法 ==========
    loadTaskConfig() {
      getScheduledTaskConfig().then(response => {
        const data = response.data || response
        if (data && data.id) {
          this.taskForm.enabled = data.enabled !== undefined ? data.enabled : false
          this.taskForm.includeWeather = data.includeWeather !== undefined ? data.includeWeather : true
          this.taskForm.includeEvents = data.includeEvents !== undefined ? data.includeEvents : true
          this.taskForm.intervalType = data.intervalType || 'CRON'
          this.taskForm.cronExpression = data.cronExpression || '0 0 8 * * ?'
          this.taskForm.intervalValue = data.intervalValue || null
          this.taskForm.recipientEmail = data.recipientEmail || ''
          this.taskForm.emailSubject = data.emailSubject || '【每日推送】您的日程与天气'
          if (data.eventStatusFilter) {
            try {
              this.taskForm.eventStatusFilterList = JSON.parse(data.eventStatusFilter)
            } catch (e) {
              this.taskForm.eventStatusFilterList = ['PENDING', 'IN_PROGRESS', 'OVERDUE']
            }
          }
        }
      }).catch(() => {})
    },

    handleTaskEnabledChange(value) {
      ElMessage.info(value ? '已启用，请点击"保存配置"生效' : '已禁用，请点击"保存配置"生效')
    },

    saveTaskConfig() {
      if (this.taskForm.includeEvents && this.taskForm.eventStatusFilterList.length === 0) {
        ElMessage.warning('请至少选择一个事务状态')
        return
      }
      const config = {
        enabled: this.taskForm.enabled,
        includeWeather: this.taskForm.includeWeather,
        includeEvents: this.taskForm.includeEvents,
        eventStatusFilter: JSON.stringify(this.taskForm.eventStatusFilterList),
        intervalType: this.taskForm.intervalType,
        cronExpression: this.taskForm.cronExpression,
        intervalValue: this.taskForm.intervalValue,
        recipientEmail: this.taskForm.recipientEmail,
        emailSubject: this.taskForm.emailSubject
      }
      saveScheduledTaskConfig(config).then(() => {
        ElMessage.success('定时任务配置保存成功')
      }).catch(() => {
        ElMessage.error('保存失败')
      })
    },

    triggerNow() {
      ElMessageBox.confirm('确认立即执行一次定时任务吗？将向配置的邮箱发送邮件。', '提示', {
        confirmButtonText: '确定执行',
        cancelButtonText: '取消',
        type: 'info'
      }).then(() => {
        this.triggerLoading = true
        triggerScheduledTask().then(() => {
          ElMessage.success('执行成功，邮件已发送')
        }).catch(() => {
          ElMessage.error('执行失败，请检查邮件配置')
        }).finally(() => {
          this.triggerLoading = false
        })
      }).catch(() => {})
    },

    showTaskLogs() {
      this.taskLogDialogVisible = true
      getScheduledTaskLogs().then(response => {
        this.taskLogs = (response.data || response) || []
      }).catch(() => {
        this.taskLogs = []
      })
    },

    setCron(expression) {
      this.taskForm.cronExpression = expression
    },

    // ========== 书签设置相关方法 ==========
    async fetchBookmarkSettings() {
      try {
        const response = await getBookmarkSettings()
        if (response && response.data) {
          this.bookmarkSettingForm = {
            checkIntervalHours: response.data.checkIntervalHours || 24,
            maxConcurrentChecks: response.data.maxConcurrentChecks || 20,
            aiAnalysisEnabled: response.data.aiAnalysisEnabled !== false,
            aiCacheEnabled: response.data.aiCacheEnabled !== false
          }
        }
      } catch (error) {
        console.error('获取书签设置失败', error)
      }
    },

    async fetchBookmarkCacheInfo() {
      try {
        const response = await getCacheInfo()
        if (response && response.data) {
          this.bookmarkCacheInfo = response.data || { cacheSize: 0, hitRate: 0 }
        }
      } catch (error) {
        console.error('获取缓存信息失败', error)
      }
    },

    async handleSaveBookmarkSettings() {
      try {
        const response = await saveBookmarkSettings(this.bookmarkSettingForm)
        if (response && response.code === 200) {
          ElMessage.success('保存成功')
        } else {
          ElMessage.error(response.msg || '保存失败')
        }
      } catch (error) {
        ElMessage.error('保存失败')
      }
    },

    handleResetBookmarkSettings() {
      this.bookmarkSettingForm = {
        checkIntervalHours: 24,
        maxConcurrentChecks: 20,
        aiAnalysisEnabled: true,
        aiCacheEnabled: true
      }
    },

    async handleClearBookmarkCache() {
      try {
        await ElMessageBox.confirm('确定要清空AI缓存吗？', '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        const response = await clearCache()
        if (response && response.code === 200) {
          ElMessage.success('缓存已清空')
          this.fetchBookmarkCacheInfo()
        } else {
          ElMessage.error(response.msg || '清空缓存失败')
        }
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('清空缓存失败')
        }
      }
    },

    // ========== 系统信息相关方法 ==========
    loadSystemInfo() {
      this.systemInfoLoading = true
      request({
        url: '/system/info',
        method: 'get'
      }).then(response => {
        this.systemInfo = response.data || {}
        this.systemInfoLoading = false
      }).catch(() => {
        this.systemInfo = {}
        this.systemInfoLoading = false
        ElMessage.error('获取系统信息失败')
      })
    },

    getProgressColor(percent) {
      if (percent < 60) return '#67c23a'
      if (percent < 80) return '#e6a23c'
      return '#f56c6c'
    }
  }
}
</script>

<style scoped>
.config-container {
  padding: 15px;
  margin: 0;
  height: calc(100vh - 60px);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.box-card {
  flex: 1;
  margin: 0;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.box-card :deep(.el-card__body) {
  flex: 1;
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
}

.box-card :deep(.el-card__header) {
  padding: 15px 20px;
  border-bottom: 1px solid #eee;
}

.box-card :deep(.el-tabs) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.box-card :deep(.el-tabs__header) {
  margin: 0;
  background: #f5f7fa;
  border-bottom: 1px solid #e4e7ed;
}

.box-card :deep(.el-tabs__content) {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.config-form {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  background: #fff;
  border-radius: 4px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
}

.el-divider {
  margin: 24px 0 16px;
}

.clearfix:before,
.clearfix:after {
  display: table;
  content: '';
}

.clearfix:after {
  clear: both;
}

.image-preview {
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 4px;
  display: inline-block;
}

.image-error {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 400px;
  height: 225px;
  background: #f5f7fa;
  color: #909399;
  font-size: 14px;
}

.background-uploader :deep(.el-upload-dragger) {
  padding: 20px;
}

.cron-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.cron-presets .el-button {
  margin: 0;
}

.cache-info {
  margin-top: 30px;
}

.cache-info h3 {
  margin-bottom: 20px;
  color: #303133;
}

.system-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  padding: 10px;
}

.info-card {
  min-height: 280px;
  display: flex;
  flex-direction: column;
}

.info-card :deep(.el-card__body) {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.info-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
}

.info-card-icon {
  font-size: 18px;
  color: #409eff;
}

.info-card-title {
  font-weight: 600;
  font-size: 14px;
  color: #303133;
}

.info-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
}

.info-row.placeholder {
  visibility: hidden;
  flex: 1;
}

.info-label {
  width: 100px;
  color: #909399;
  font-size: 13px;
  flex-shrink: 0;
}

.info-value {
  flex: 1;
  font-size: 13px;
  color: #303133;
  font-weight: 500;
  text-align: right;
}

.progress-row {
  align-items: flex-start;
}

.progress-container {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  justify-content: flex-end;
}

.progress-text {
  font-size: 13px;
  color: #67c23a;
  font-weight: 500;
  min-width: 36px;
  text-align: right;
}

.refresh-button {
  text-align: center;
  margin-top: 20px;
}

@media (max-width: 900px) {
  .system-info-grid {
    grid-template-columns: 1fr;
  }
}
</style>
