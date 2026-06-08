<template>
  <div class="ai-chat-container" :class="{ 'fullscreen': isFullscreen }">
    <!-- 左侧会话列表 -->
    <div class="session-sidebar" v-show="showSidebar">
      <div class="sidebar-header">
        <el-button type="primary" size="small" @click="handleNewSession" style="width: 100%">
          <i class="el-icon-plus"></i> 新建对话
        </el-button>
      </div>
      <div class="session-list">
        <div
          v-for="session in sessions"
          :key="session.id"
          :class="['session-item', { active: currentSessionId === session.id }]"
          @click="switchSession(session)"
          @contextmenu.prevent="showSessionMenu($event, session)"
        >
          <i class="el-icon-chat-dot-round session-icon"></i>
          <span class="session-title" v-if="editingSessionId !== session.id">{{ session.title }}</span>
          <el-input
            v-else
            v-model="editingTitle"
            size="small"
            @blur="confirmRename"
            @keydown.enter="confirmRename"
            @click.stop
            ref="renameInput"
          />
          <span class="session-time">{{ formatSessionTime(session.updateTime) }}</span>
        </div>
        <div v-if="sessions.length === 0" class="session-empty">
          <p>暂无对话</p>
        </div>
      </div>
      <!-- 系统提示词模板 -->
      <div class="sidebar-footer">
        <el-select v-model="selectedPromptTemplateId" placeholder="选择提示词模板" size="small" @change="applyPromptTemplate" style="width: 100%" clearable>
          <el-option v-for="t in promptTemplates" :key="t.id" :label="t.name" :value="t.id" />
        </el-select>
      </div>
    </div>

    <!-- 右侧聊天区域 -->
    <div class="chat-main">
      <div class="chat-header">
        <div class="header-left">
          <el-button type="text" @click="showSidebar = !showSidebar" class="sidebar-toggle">
            <i :class="showSidebar ? 'el-icon-s-fold' : 'el-icon-s-unfold'"></i>
          </el-button>
          <span class="header-title">
            <i class="el-icon-robot"></i>
            {{ currentSession ? currentSession.title : 'AI 智能助手' }}
          </span>
        </div>
        <div class="header-actions">
          <el-radio-group v-model="currentProvider" size="small" @change="handleProviderChange">
            <el-radio-button label="deepseek">DeepSeek</el-radio-button>
            <el-radio-button label="qwen" :disabled="!qwenEnabled">千问</el-radio-button>
          </el-radio-group>
          <el-tooltip :content="webSearchEnabled ? '联网搜索已开启' : '联网搜索已关闭'" placement="top">
            <el-button
              :type="webSearchEnabled ? 'primary' : 'default'"
              size="small"
              @click="webSearchEnabled = !webSearchEnabled"
              :disabled="!aiEnabled"
            >
              <i class="el-icon-search"></i> {{ webSearchEnabled ? '搜索开' : '搜索' }}
            </el-button>
          </el-tooltip>
          <el-button type="text" @click="toggleFullscreen">
            <i :class="isFullscreen ? 'el-icon-shrink' : 'el-icon-full-screen'"></i>
          </el-button>
        </div>
      </div>

      <!-- AI服务未启用提示 -->
      <div class="chat-status" v-if="!aiEnabled && !qwenEnabled">
        <el-alert title="AI服务未启用" type="warning" :closable="false" show-icon>
          <template #default>
            请在 <el-link type="primary" @click="$router.push('/system/config')">系统配置</el-link> 中启用 DeepSeek 或千问 AI 服务
          </template>
        </el-alert>
      </div>

      <!-- 消息区域 -->
      <div class="chat-wrapper" ref="chatWrapper" v-if="aiEnabled || qwenEnabled">
        <div class="chat-messages" v-if="messages.length > 0">
          <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
            <div class="message-avatar">
              <el-avatar :size="36" :class="msg.role">
                <i :class="msg.role === 'user' ? 'el-icon-user' : 'el-icon-robot'"></i>
              </el-avatar>
            </div>
            <div class="message-content">
              <div class="message-header">
                <span class="message-role">{{ msg.role === 'user' ? '我' : 'AI助手' }}</span>
                <span class="message-time">{{ formatTime(msg.createTime || msg.timestamp) }}</span>
              </div>
              <div class="message-bubble" v-html="renderMarkdown(msg.content)"></div>
              <!-- AI回复操作按钮 -->
              <div class="message-actions" v-if="msg.role === 'assistant' && !streaming">
                <el-tooltip content="复制" placement="top">
                  <el-button type="text" size="small" @click="copyMessage(msg.content)">
                    <i class="el-icon-document-copy"></i>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="重新生成" placement="top">
                  <el-button type="text" size="small" @click="regenerateMessage(index)">
                    <i class="el-icon-refresh"></i>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="继续生成" placement="top" v-if="isLastAssistantMessage(index)">
                  <el-button type="text" size="small" @click="continueGenerate">
                    <i class="el-icon-right"></i>
                  </el-button>
                </el-tooltip>
              </div>
            </div>
          </div>
          <!-- 流式输出时的打字指示器 -->
          <div v-if="streaming" class="message assistant">
            <div class="message-avatar">
              <el-avatar :size="36" class="assistant">
                <i class="el-icon-robot"></i>
              </el-avatar>
            </div>
            <div class="message-content">
              <div class="message-header">
                <span class="message-role">AI助手</span>
                <span class="streaming-indicator">正在输入...</span>
              </div>
              <div class="message-bubble" v-html="renderMarkdown(streamingContent)"></div>
            </div>
          </div>
        </div>
        <div class="chat-empty" v-else>
          <div class="empty-content">
            <i class="el-icon-robot empty-icon"></i>
            <p>您好！我是 AI 智能助手</p>
            <p class="empty-hint">有什么我可以帮助您的吗？</p>
            <!-- 快捷提示词 -->
            <div class="quick-prompts" v-if="promptTemplates.length > 0">
              <div class="quick-prompts-title">快捷指令</div>
              <div class="quick-prompts-list">
                <el-button
                  v-for="t in promptTemplates.slice(0, 4)"
                  :key="t.id"
                  size="small"
                  round
                  @click="useQuickPrompt(t)"
                >{{ t.name }}</el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 输入区域 -->
      <div class="chat-input-area">
        <!-- 系统提示词输入 -->
        <div class="system-prompt-area" v-if="showSystemPrompt">
          <el-input
            v-model="systemPrompt"
            size="small"
            placeholder="设置系统提示词，定义AI的角色和行为..."
            clearable
            @blur="saveSystemPrompt"
          >
            <template #prepend>System Prompt</template>
          </el-input>
        </div>
        <div class="input-main">
          <el-button type="text" @click="showSystemPrompt = !showSystemPrompt" class="prompt-toggle" title="系统提示词">
            <i class="el-icon-setting"></i>
          </el-button>
          <el-input
            type="textarea"
            v-model="inputMessage"
            :rows="3"
            placeholder="请输入您的问题，按 Ctrl+Enter 发送..."
            @keydown="handleKeyDown"
            :disabled="!(aiEnabled || qwenEnabled) || streaming"
            resize="none"
          ></el-input>
        </div>
        <div class="input-actions">
          <div class="input-left">
            <span class="input-hint">Ctrl+Enter 发送</span>
          </div>
          <div class="input-right">
            <el-button
              v-if="streaming"
              type="danger"
              size="small"
              @click="stopStreaming"
            >
              <i class="el-icon-video-pause"></i> 停止
            </el-button>
            <el-button
              type="primary"
              :disabled="!canSend"
              @click="sendMessage"
              :loading="false"
            >
              <i class="el-icon-s-promotion"></i> 发送
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 会话右键菜单 -->
    <div v-if="contextMenu.visible" class="context-menu" :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }">
      <div class="context-menu-item" @click="renameSession">
        <i class="el-icon-edit"></i> 重命名
      </div>
      <div class="context-menu-item danger" @click="handleDeleteSession">
        <i class="el-icon-delete"></i> 删除
      </div>
    </div>
  </div>
</template>

<script>
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js'
import {
  checkAiStatus, getAiConfig, streamChat,
  getSessions, createSession, updateSession, deleteSession,
  getSessionMessages, addSessionMessage,
  getSystemPromptTemplates
} from '@/api/ai'

// 配置 marked
marked.setOptions({
  highlight: function(code, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(code, { language: lang }).value
    }
    return hljs.highlightAuto(code).value
  },
  breaks: true,
  gfm: true
})

export default {
  name: 'AiChat',

  data() {
    return {
      // 状态
      inputMessage: '',
      messages: [],
      streaming: false,
      streamingContent: '',
      aiEnabled: false,
      webSearchEnabled: false,
      currentProvider: 'deepseek',
      qwenEnabled: false,
      qwenWebSearchEnabled: false,
      isFullscreen: false,
      streamController: null,

      // 会话管理
      sessions: [],
      currentSessionId: null,
      currentSession: null,
      showSidebar: true,

      // 系统提示词
      systemPrompt: '',
      showSystemPrompt: false,
      promptTemplates: [],
      selectedPromptTemplateId: null,

      // 右键菜单
      contextMenu: { visible: false, x: 0, y: 0, session: null },

      // 重命名
      editingSessionId: null,
      editingTitle: ''
    }
  },

  computed: {
    canSend() {
      return (this.aiEnabled || this.qwenEnabled) && !this.streaming && this.inputMessage.trim()
    }
  },

  created() {
    this.checkStatus()
    this.loadSessions()
    this.loadPromptTemplates()
    document.addEventListener('click', this.hideContextMenu)
    document.addEventListener('keydown', this.handleKeydownEscape)
  },

  beforeUnmount() {
    document.removeEventListener('click', this.hideContextMenu)
    document.removeEventListener('keydown', this.handleKeydownEscape)
    if (this.streamController) {
      this.streamController.abort()
    }
  },

  methods: {
    async checkStatus() {
      try {
        const res = await checkAiStatus()
        this.aiEnabled = res.data === true
      } catch (e) {
        this.aiEnabled = false
      }
      try {
        const res = await getAiConfig()
        if (res.data) {
          this.webSearchEnabled = res.data.webSearchEnabled || false
          this.qwenEnabled = res.data.qwenEnabled || false
          this.qwenWebSearchEnabled = res.data.qwenWebSearchEnabled || false
          if (this.qwenEnabled && this.qwenWebSearchEnabled && !this.webSearchEnabled) {
            this.currentProvider = 'qwen'
          }
        }
      } catch (e) { /* ignore */ }
    },

    // ========== 会话管理 ==========
    async loadSessions() {
      try {
        const res = await getSessions()
        this.sessions = res.data || []
        // 如果没有当前会话且有会话列表，选择第一个
        if (!this.currentSessionId && this.sessions.length > 0) {
          await this.switchSession(this.sessions[0])
        }
      } catch (e) { /* ignore */ }
    },

    async handleNewSession() {
      try {
        const res = await createSession({
          title: '新对话',
          systemPrompt: this.systemPrompt || undefined,
          provider: this.currentProvider
        })
        if (res.data) {
          this.sessions.unshift(res.data)
          await this.switchSession(res.data)
        }
      } catch (e) { /* ignore */ }
    },

    async switchSession(session) {
      if (this.streaming) return
      this.currentSessionId = session.id
      this.currentSession = session
      this.systemPrompt = session.systemPrompt || ''
      this.showSystemPrompt = !!session.systemPrompt
      try {
        const res = await getSessionMessages(session.id)
        this.messages = (res.data || []).map(m => ({
          role: m.role,
          content: m.content,
          timestamp: m.createTime,
          createTime: m.createTime
        }))
        this.$nextTick(() => this.scrollToBottom())
      } catch (e) { /* ignore */ }
    },

    showSessionMenu(event, session) {
      this.contextMenu = { visible: true, x: event.clientX, y: event.clientY, session }
    },

    hideContextMenu() {
      this.contextMenu.visible = false
    },

    renameSession() {
      const session = this.contextMenu.session
      if (!session) return
      this.editingSessionId = session.id
      this.editingTitle = session.title
      this.contextMenu.visible = false
      this.$nextTick(() => {
        const input = this.$refs.renameInput
        if (input && input.focus) input.focus()
      })
    },

    async confirmRename() {
      if (!this.editingSessionId || !this.editingTitle.trim()) {
        this.editingSessionId = null
        return
      }
      try {
        await updateSession(this.editingSessionId, { title: this.editingTitle.trim() })
        const session = this.sessions.find(s => s.id === this.editingSessionId)
        if (session) session.title = this.editingTitle.trim()
        if (this.currentSessionId === this.editingSessionId) {
          this.currentSession.title = this.editingTitle.trim()
        }
      } catch (e) { /* ignore */ }
      this.editingSessionId = null
    },

    async handleDeleteSession() {
      const session = this.contextMenu.session
      if (!session) return
      this.contextMenu.visible = false
      try {
        await this.$confirm('确定要删除这个对话吗？', '提示', { type: 'warning' })
        await deleteSession(session.id)
        this.sessions = this.sessions.filter(s => s.id !== session.id)
        if (this.currentSessionId === session.id) {
          this.currentSessionId = null
          this.currentSession = null
          this.messages = []
          if (this.sessions.length > 0) {
            await this.switchSession(this.sessions[0])
          }
        }
      } catch (e) { /* ignore */ }
    },

    // ========== 系统提示词 ==========
    async loadPromptTemplates() {
      try {
        const res = await getSystemPromptTemplates()
        this.promptTemplates = res.data || []
      } catch (e) { /* ignore */ }
    },

    async applyPromptTemplate(templateId) {
      if (!templateId) return
      const template = this.promptTemplates.find(t => t.id === templateId)
      if (!template) return
      this.systemPrompt = template.prompt
      this.showSystemPrompt = true
      // 更新当前会话的系统提示词
      if (this.currentSessionId) {
        try {
          await updateSession(this.currentSessionId, { systemPrompt: template.prompt })
          if (this.currentSession) this.currentSession.systemPrompt = template.prompt
        } catch (e) { /* ignore */ }
      }
    },

    async saveSystemPrompt() {
      if (this.currentSessionId) {
        try {
          await updateSession(this.currentSessionId, { systemPrompt: this.systemPrompt })
          if (this.currentSession) this.currentSession.systemPrompt = this.systemPrompt
        } catch (e) { /* ignore */ }
      }
    },

    useQuickPrompt(template) {
      this.systemPrompt = template.prompt
      this.showSystemPrompt = true
      if (this.currentSessionId) {
        updateSession(this.currentSessionId, { systemPrompt: template.prompt }).catch(() => { /* ignore */ })
      }
    },

    // ========== 消息发送 ==========
    async sendMessage() {
      if (!this.canSend) return

      // 确保有当前会话
      if (!this.currentSessionId) {
        await this.handleNewSession()
        if (!this.currentSessionId) return
      }

      const userContent = this.inputMessage.trim()
      this.inputMessage = ''

      // 添加用户消息到界面
      const userMessage = { role: 'user', content: userContent, timestamp: new Date() }
      this.messages.push(userMessage)
      this.scrollToBottom()

      // 保存用户消息到后端
      addSessionMessage(this.currentSessionId, { role: 'user', content: userContent }).catch(() => { /* ignore */ })

      // 构建消息列表用于API
      const apiMessages = []
      if (this.systemPrompt) {
        apiMessages.push({ role: 'system', content: this.systemPrompt })
      }
      apiMessages.push(...this.messages.map(m => ({ role: m.role, content: m.content })))

      // 流式输出
      this.streaming = true
      this.streamingContent = ''

      this.streamController = streamChat(
        apiMessages,
        this.webSearchEnabled,
        this.currentProvider,
        (chunk) => {
          this.streamingContent += chunk
          this.scrollToBottom()
        },
        async () => {
          // 流式完成
          this.streaming = false
          const aiContent = this.streamingContent
          this.streamingContent = ''
          if (aiContent) {
            const aiMessage = { role: 'assistant', content: aiContent, timestamp: new Date() }
            this.messages.push(aiMessage)
            // 保存AI消息到后端
            addSessionMessage(this.currentSessionId, { role: 'assistant', content: aiContent }).catch(() => { /* ignore */ })
          }
          this.streamController = null
          this.scrollToBottom()
        },
        (err) => {
          this.streaming = false
          this.streamingContent = ''
          this.streamController = null
          this.$message.error('AI回复失败：' + (err.message || '请检查配置'))
          const errorMessage = { role: 'assistant', content: '抱歉，我遇到了一些问题，请稍后再试。', timestamp: new Date() }
          this.messages.push(errorMessage)
          addSessionMessage(this.currentSessionId, { role: 'assistant', content: errorMessage.content }).catch(() => { /* ignore */ })
        }
      )
    },

    stopStreaming() {
      if (this.streamController) {
        this.streamController.abort()
        this.streamController = null
      }
      if (this.streamingContent) {
        const aiContent = this.streamingContent
        this.streamingContent = ''
        const aiMessage = { role: 'assistant', content: aiContent, timestamp: new Date() }
        this.messages.push(aiMessage)
        if (this.currentSessionId) {
          addSessionMessage(this.currentSessionId, { role: 'assistant', content: aiContent }).catch(() => { /* ignore */ })
        }
      }
      this.streaming = false
    },

    // ========== AI回复操作 ==========
    copyMessage(content) {
      navigator.clipboard.writeText(content).then(() => {
        this.$message.success('已复制到剪贴板')
      }).catch(() => {
        // fallback
        const textarea = document.createElement('textarea')
        textarea.value = content
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
        this.$message.success('已复制到剪贴板')
      })
    },

    async regenerateMessage(index) {
      if (this.streaming) return
      // 移除当前AI回复及之后的所有消息
      this.messages = this.messages.slice(0, index)
      // 重新发送最后一条用户消息
      const lastUserMsg = [...this.messages].reverse().find(m => m.role === 'user')
      if (lastUserMsg) {
        this.inputMessage = ''
        // 构建消息列表
        const apiMessages = []
        if (this.systemPrompt) {
          apiMessages.push({ role: 'system', content: this.systemPrompt })
        }
        apiMessages.push(...this.messages.map(m => ({ role: m.role, content: m.content })))

        this.streaming = true
        this.streamingContent = ''

        this.streamController = streamChat(
          apiMessages,
          this.webSearchEnabled,
          this.currentProvider,
          (chunk) => {
            this.streamingContent += chunk
            this.scrollToBottom()
          },
          async () => {
            this.streaming = false
            const aiContent = this.streamingContent
            this.streamingContent = ''
            if (aiContent) {
              const aiMessage = { role: 'assistant', content: aiContent, timestamp: new Date() }
              this.messages.push(aiMessage)
              if (this.currentSessionId) {
                addSessionMessage(this.currentSessionId, { role: 'assistant', content: aiContent }).catch(() => { /* ignore */ })
              }
            }
            this.streamController = null
            this.scrollToBottom()
          },
          (err) => {
            this.streaming = false
            this.streamingContent = ''
            this.streamController = null
            this.$message.error('重新生成失败：' + (err.message || '请检查配置'))
          }
        )
      }
    },

    async continueGenerate() {
      if (this.streaming) return
      const apiMessages = []
      if (this.systemPrompt) {
        apiMessages.push({ role: 'system', content: this.systemPrompt })
      }
      apiMessages.push(...this.messages.map(m => ({ role: m.role, content: m.content })))
      // 添加继续生成提示
      apiMessages.push({ role: 'user', content: '请继续' })

      this.streaming = true
      this.streamingContent = ''

      this.streamController = streamChat(
        apiMessages,
        this.webSearchEnabled,
        this.currentProvider,
        (chunk) => {
          this.streamingContent += chunk
          this.scrollToBottom()
        },
        async () => {
          this.streaming = false
          const aiContent = this.streamingContent
          this.streamingContent = ''
          if (aiContent) {
            // 追加到最后一条AI消息
            const lastMsg = this.messages[this.messages.length - 1]
            if (lastMsg && lastMsg.role === 'assistant') {
              lastMsg.content += aiContent
            } else {
              this.messages.push({ role: 'assistant', content: aiContent, timestamp: new Date() })
            }
            if (this.currentSessionId) {
              addSessionMessage(this.currentSessionId, { role: 'assistant', content: aiContent }).catch(() => { /* ignore */ })
            }
          }
          this.streamController = null
          this.scrollToBottom()
        },
        (err) => {
          this.streaming = false
          this.streamingContent = ''
          this.streamController = null
          this.$message.error('继续生成失败：' + (err.message || '请检查配置'))
        }
      )
    },

    isLastAssistantMessage(index) {
      // 是否是消息列表中最后一条assistant消息
      for (let i = this.messages.length - 1; i >= 0; i--) {
        if (this.messages[i].role === 'assistant') {
          return i === index
        }
      }
      return false
    },

    // ========== 工具方法 ==========
    handleKeyDown(e) {
      if (e.key === 'Enter' && e.ctrlKey) {
        e.preventDefault()
        this.sendMessage()
      }
    },

    handleKeydownEscape(e) {
      if (e.key === 'Escape' && this.isFullscreen) {
        this.toggleFullscreen()
      }
    },

    handleProviderChange(provider) {
      if (provider === 'qwen') {
        this.webSearchEnabled = this.qwenWebSearchEnabled
      }
    },

    toggleFullscreen() {
      this.isFullscreen = !this.isFullscreen
      if (this.isFullscreen) {
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = ''
      }
      this.$nextTick(() => this.scrollToBottom())
    },

    scrollToBottom() {
      this.$nextTick(() => {
        const wrapper = this.$refs.chatWrapper
        if (wrapper) {
          wrapper.scrollTop = wrapper.scrollHeight
        }
      })
    },

    formatTime(timestamp) {
      if (!timestamp) return ''
      const date = new Date(timestamp)
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    },

    formatSessionTime(time) {
      if (!time) return ''
      const date = new Date(time)
      const now = new Date()
      const diff = now - date
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
      if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
    },

    renderMarkdown(content) {
      if (!content) return ''
      try {
        const html = marked.parse(content)
        // 添加代码块复制按钮
        return DOMPurify.sanitize(html, {
          ADD_TAGS: ['code', 'pre'],
          ADD_ATTR: ['class', 'language']
        })
      } catch {
        return content.replace(/\n/g, '<br>')
      }
    }
  }
}
</script>

<style scoped>
@import 'highlight.js/styles/atom-one-dark.css';

.ai-chat-container {
  display: flex;
  height: calc(100vh - 60px);
  background-color: #f5f7fa;
  margin: 0;
  padding: 0;
  position: relative;
}

.ai-chat-container.fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100vh;
  z-index: 9999;
  background-color: #fff;
}

/* ========== 左侧会话列表 ========== */
.session-sidebar {
  width: 260px;
  min-width: 260px;
  background-color: #fff;
  border-right: 1px solid #e4e7ed;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 12px;
  border-bottom: 1px solid #eee;
}

.session-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.session-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-bottom: 4px;
  position: relative;
}

.session-item:hover {
  background-color: #f5f7fa;
}

.session-item.active {
  background-color: #ecf5ff;
  color: #409EFF;
}

.session-icon {
  margin-right: 8px;
  flex-shrink: 0;
}

.session-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.session-time {
  font-size: 11px;
  color: #c0c4cc;
  margin-left: 8px;
  flex-shrink: 0;
}

.session-empty {
  text-align: center;
  color: #c0c4cc;
  padding: 30px 0;
  font-size: 13px;
}

.sidebar-footer {
  padding: 12px;
  border-top: 1px solid #eee;
}

/* ========== 右侧聊天区域 ========== */
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 15px;
  background-color: #fff;
  border-bottom: 1px solid #eee;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sidebar-toggle {
  font-size: 18px;
  padding: 4px 8px;
}

.header-title {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
}

.header-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.chat-status {
  padding: 10px 15px;
  background-color: #fff;
  border-bottom: 1px solid #eee;
  flex-shrink: 0;
}

.chat-wrapper {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background-color: #f5f7fa;
  min-height: 0;
}

.ai-chat-container.fullscreen .chat-wrapper {
  padding: 20px;
}

.chat-messages {
  max-width: 900px;
  margin: 0 auto;
}

.ai-chat-container.fullscreen .chat-messages {
  max-width: 1100px;
}

.message {
  display: flex;
  margin-bottom: 20px;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.message.user {
  flex-direction: row-reverse;
}

.message-avatar {
  flex-shrink: 0;
  margin: 0 10px;
}

.message-avatar :deep(.el-avatar.user) {
  background-color: #409EFF;
}

.message-avatar :deep(.el-avatar.assistant) {
  background-color: #67C23A;
}

.message-content {
  max-width: 75%;
  min-width: 60px;
}

.message-header {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
  font-size: 12px;
}

.message.user .message-header {
  flex-direction: row-reverse;
}

.message-role {
  font-weight: bold;
  color: #303133;
  margin: 0 4px;
}

.message-time {
  color: #909399;
}

.streaming-indicator {
  color: #67C23A;
  font-size: 12px;
  margin-left: 8px;
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}

.message-bubble {
  background-color: #fff;
  padding: 12px 16px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  line-height: 1.7;
  word-break: break-word;
  font-size: 14px;
}

.message.user .message-bubble {
  background-color: #409EFF;
  color: #fff;
}

.message.assistant .message-bubble {
  color: #303133;
}

/* Markdown 样式 */
.message-bubble :deep(h1), .message-bubble :deep(h2), .message-bubble :deep(h3) {
  margin: 12px 0 8px;
  font-weight: bold;
}

.message-bubble :deep(h1) { font-size: 1.4em; }
.message-bubble :deep(h2) { font-size: 1.2em; }
.message-bubble :deep(h3) { font-size: 1.1em; }

.message-bubble :deep(p) {
  margin: 6px 0;
}

.message-bubble :deep(ul), .message-bubble :deep(ol) {
  padding-left: 20px;
  margin: 6px 0;
}

.message-bubble :deep(li) {
  margin: 3px 0;
}

.message-bubble :deep(pre) {
  background-color: #282c34;
  color: #abb2bf;
  padding: 12px;
  border-radius: 8px;
  overflow-x: auto;
  margin: 10px 0;
  position: relative;
}

.message-bubble :deep(pre code) {
  background: none;
  padding: 0;
  font-size: 13px;
  line-height: 1.5;
  font-family: 'Menlo', 'Monaco', 'Consolas', monospace;
}

.message-bubble :deep(code) {
  background-color: #f0f2f5;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Menlo', 'Monaco', 'Consolas', monospace;
  font-size: 0.9em;
}

.message.user .message-bubble :deep(code) {
  background-color: rgba(255, 255, 255, 0.2);
}

.message-bubble :deep(blockquote) {
  border-left: 4px solid #409EFF;
  padding-left: 12px;
  margin: 8px 0;
  color: #606266;
}

.message-bubble :deep(table) {
  border-collapse: collapse;
  margin: 8px 0;
  width: 100%;
}

.message-bubble :deep(th), .message-bubble :deep(td) {
  border: 1px solid #dcdfe6;
  padding: 6px 12px;
  text-align: left;
}

.message-bubble :deep(th) {
  background-color: #f5f7fa;
  font-weight: bold;
}

/* 消息操作按钮 */
.message-actions {
  display: flex;
  gap: 4px;
  margin-top: 4px;
  opacity: 0;
  transition: opacity 0.2s;
}

.message:hover .message-actions {
  opacity: 1;
}

.message-actions .el-button {
  color: #909399;
  padding: 2px 6px;
}

.message-actions .el-button:hover {
  color: #409EFF;
}

/* 空状态 */
.chat-empty {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.empty-content {
  text-align: center;
  color: #909399;
}

.empty-icon {
  font-size: 56px;
  color: #409EFF;
  margin-bottom: 15px;
}

.empty-content p {
  margin: 8px 0;
  font-size: 16px;
}

.empty-hint {
  font-size: 14px !important;
  color: #c0c4cc;
}

.quick-prompts {
  margin-top: 24px;
}

.quick-prompts-title {
  font-size: 13px;
  color: #909399;
  margin-bottom: 10px;
}

.quick-prompts-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

/* ========== 输入区域 ========== */
.chat-input-area {
  padding: 10px 15px;
  background-color: #fff;
  border-top: 1px solid #eee;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
}

.system-prompt-area {
  margin-bottom: 8px;
}

.input-main {
  display: flex;
  gap: 8px;
  align-items: flex-end;
}

.prompt-toggle {
  flex-shrink: 0;
  font-size: 16px;
  padding: 6px;
  color: #909399;
}

.prompt-toggle:hover {
  color: #409EFF;
}

.input-main :deep(.el-textarea) {
  flex: 1;
}

.input-main :deep(.el-textarea__inner) {
  border: 1px solid #dcdfe6;
  background-color: #f5f7fa;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
}

.input-main :deep(.el-textarea__inner:focus) {
  border-color: #409EFF;
}

.input-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.input-left {
  display: flex;
  align-items: center;
}

.input-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-hint {
  font-size: 12px;
  color: #909399;
}

/* ========== 右键菜单 ========== */
.context-menu {
  position: fixed;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  padding: 4px 0;
  z-index: 10000;
  min-width: 120px;
}

.context-menu-item {
  padding: 8px 16px;
  cursor: pointer;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #303133;
}

.context-menu-item:hover {
  background-color: #f5f7fa;
}

.context-menu-item.danger {
  color: #F56C6C;
}

.context-menu-item.danger:hover {
  background-color: #fef0f0;
}
</style>
