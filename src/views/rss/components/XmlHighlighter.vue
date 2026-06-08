<template>
  <div class="xml-highlighter">
    <pre class="xml-content"><code v-html="highlightedXml"></code></pre>
  </div>
</template>

<script>
export default {
  name: 'XmlHighlighter',
  props: {
    xml: {
      type: String,
      default: ''
    }
  },
  computed: {
    highlightedXml() {
      if (!this.xml) return ''
      let result = this.escapeHtml(this.xml)
      result = result.replace(/(&lt;\/?)([\w:-]+)/g, '$1<span class="xml-tag">$2</span>')
      result = result.replace(/([\w:-]+)(=)/g, '<span class="xml-attr">$1</span>$2')
      result = result.replace(/(=&quot;)(.*?)(&quot;)/g, '=<span class="xml-value">&quot;$2&quot;</span>')
      result = result.replace(/(&lt;\?)(.*?)(\?&gt;)/g, '<span class="xml-declaration">$1$2$3</span>')
      result = result.replace(/(&lt;!\[CDATA\[)([\s\S]*?)(\]\]&gt;)/g, '<span class="xml-cdata">$1$2$3</span>')
      result = result.replace(/(&lt;!--)([\s\S]*?)(--&gt;)/g, '<span class="xml-comment">$1$2$3</span>')
      return result
    }
  },
  methods: {
    escapeHtml(text) {
      const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }
      return text.replace(/[&<>"']/g, m => map[m])
    }
  }
}
</script>

<style scoped>
.xml-highlighter {
  background: #1e1e1e;
  border-radius: 4px;
  overflow: auto;
  max-height: 600px;
}

.xml-content {
  margin: 0;
  padding: 16px;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
  color: #d4d4d4;
  white-space: pre-wrap;
  word-break: break-all;
}

:deep(.xml-tag) {
  color: #569cd6;
}

:deep(.xml-attr) {
  color: #9cdcfe;
}

:deep(.xml-value) {
  color: #ce9178;
}

:deep(.xml-declaration) {
  color: #808080;
}

:deep(.xml-cdata) {
  color: #6a9955;
}

:deep(.xml-comment) {
  color: #6a9955;
  font-style: italic;
}
</style>
