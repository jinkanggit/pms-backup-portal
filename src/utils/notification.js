/**
 * 浏览器通知工具类
 * 使用 Web Notification API 实现前端本地提醒
 */

class NotificationUtil {
  constructor() {
    this.permission = 'default'
    this.checkPermission()
  }

  /**
   * 检查当前通知权限状态
   */
  checkPermission() {
    if ('Notification' in window) {
      this.permission = Notification.permission
    }
  }

  /**
   * 请求通知权限
   * @returns {Promise<string>} 权限状态: 'granted', 'denied', 'default'
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      console.warn('当前浏览器不支持 Notification API')
      return 'denied'
    }

    if (this.permission === 'granted') {
      return 'granted'
    }

    if (this.permission === 'denied') {
      console.warn('通知权限已被拒绝')
      return 'denied'
    }

    try {
      const permission = await Notification.requestPermission()
      this.permission = permission
      return permission
    } catch (error) {
      console.error('请求通知权限失败:', error)
      return 'denied'
    }
  }

  /**
   * 发送浏览器通知
   * @param {Object} options - 通知选项
   * @param {string} options.title - 通知标题
   * @param {string} options.body - 通知内容
   * @param {string} [options.icon] - 通知图标
   * @param {string} [options.tag] - 通知标签，用于去重
   * @param {string} [options.url] - 点击通知跳转的URL
   */
  sendNotification({ title, body, icon, tag, url }) {
    if (this.permission !== 'granted') {
      console.warn('通知权限未授权，无法发送通知')
      return null
    }

    const options = {
      body: body,
      icon: icon || '/favicon.ico',
      tag: tag || `notification-${Date.now()}`,
      requireInteraction: false,
      silent: false
    }

    const notification = new Notification(title, options)

    // 点击通知的事件处理
    notification.onclick = (event) => {
      event.preventDefault()
      window.focus()
      if (url) {
        window.location.href = url
      }
      notification.close()
    }

    // 自动关闭通知（5秒后）
    setTimeout(() => {
      notification.close()
    }, 5000)

    return notification
  }

  /**
   * 创建定时提醒
   * @param {Object} options - 提醒选项
   * @param {string} options.title - 提醒标题
   * @param {string} options.body - 提醒内容
   * @param {Date} options.triggerTime - 触发时间
   * @param {string} [options.tag] - 标签
   * @param {string} [options.url] - 跳转URL
   * @returns {number} 定时器ID
   */
  scheduleNotification({ title, body, triggerTime, tag, url }) {
    const now = new Date().getTime()
    const trigger = new Date(triggerTime).getTime()
    const delay = trigger - now

    if (delay <= 0) {
      console.warn('触发时间已过，将立即发送通知')
      return this.sendNotification({ title, body, tag, url })
    }

    console.log(`设置定时提醒: ${title}, ${delay / 1000}秒后触发`)

    return setTimeout(() => {
      this.sendNotification({ title, body, tag, url })
    }, delay)
  }

  /**
   * 取消定时提醒
   * @param {number} timerId - 定时器ID
   */
  cancelScheduledNotification(timerId) {
    if (timerId) {
      clearTimeout(timerId)
      console.log('已取消定时提醒')
    }
  }
}

// 导出单例
export default new NotificationUtil()
