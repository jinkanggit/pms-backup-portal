import request from '@/api/request'

export function parseVoiceText(text, provider) {
	return request({
		url: '/api/voice/parse',
		method: 'post',
		data: { text, provider }
	})
}

export function transcribeAudio(formData) {
	return request({
		url: '/api/voice/transcribe',
		method: 'post',
		data: formData,
		headers: { 'Content-Type': 'multipart/form-data' }
	})
}

export function checkVoiceStatus() {
	return request({
		url: '/api/voice/status',
		method: 'get'
	})
}
