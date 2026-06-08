<template>
  <div class="folder-tree-selector">
    <el-tree
      :data="treeData"
      :props="treeProps"
      node-key="id"
      :expand-on-click-node="false"
      :default-expand-all="true"
      highlight-current
      @node-click="handleNodeClick"
    >
      <template #default="{ node, data }">
        <span class="custom-tree-node">
          <span>
            {{ node.label }}
            <el-tag v-if="data.sourceCount !== undefined" size="small" type="info" class="count-tag">{{ data.sourceCount }}</el-tag>
          </span>
          <span class="tree-node-actions" @click.stop>
            <el-button type="primary" link size="small" @click="handleEditFolder(data)">编辑</el-button>
            <el-button type="danger" link size="small" @click="handleDeleteFolder(data)">删除</el-button>
          </span>
        </span>
      </template>
    </el-tree>
    <div class="tree-footer">
      <el-button type="primary" link size="small" @click="handleAddFolder">新建文件夹</el-button>
    </div>

    <!-- 新建/编辑文件夹 Dialog -->
    <el-dialog :title="folderDialogTitle" v-model="folderDialogVisible" width="400px" append-to-body>
      <el-form :model="folderForm" label-width="80px" :rules="folderRules" ref="folderFormRef">
        <el-form-item label="文件夹名" prop="name">
          <el-input v-model="folderForm.name" placeholder="请输入文件夹名称" />
        </el-form-item>
        <el-form-item label="上级文件夹">
          <el-select v-model="folderForm.parentId" placeholder="无（根目录）" clearable filterable style="width: 100%">
            <el-option :value="null" label="无（根目录）" />
            <el-option
              v-for="item in flatFolders"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="folderDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveFolder">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script>
import { ElMessage, ElMessageBox } from 'element-plus'
import { getRssFolderTree, getRssFolderList, createRssFolder, updateRssFolder, deleteRssFolder } from '@/api/rss'

export default {
  name: 'FolderTreeSelector',
  props: {
    modelValue: {
      type: [Number, null],
      default: null
    }
  },
  emits: ['update:modelValue', 'select', 'change'],
  data() {
    return {
      treeData: [],
      flatFolders: [],
      treeProps: {
        children: 'children',
        label: 'name'
      },
      folderDialogVisible: false,
      folderDialogTitle: '新建文件夹',
      isEditFolder: false,
      folderForm: {
        id: null,
        name: '',
        parentId: null
      },
      folderRules: {
        name: [{ required: true, message: '请输入文件夹名称', trigger: 'blur' }]
      }
    }
  },
  watch: {
    modelValue() {
      // 外部更新选中节点时高亮
    }
  },
  created() {
    this.loadTree()
  },
  methods: {
    async loadTree() {
      try {
        const response = await getRssFolderTree()
        if (response && response.code === 200) {
          const allNode = { id: null, name: '全部订阅', sourceCount: 0, children: [] }
          allNode.children = response.data || []
          this.treeData = [allNode]
        }
      } catch (error) {
        console.error('获取文件夹树失败', error)
      }
      try {
        const listResp = await getRssFolderList()
        if (listResp && listResp.code === 200) {
          this.flatFolders = listResp.data || []
        }
      } catch (error) {
        console.error('获取文件夹列表失败', error)
      }
    },
    handleNodeClick(data) {
      this.$emit('update:modelValue', data.id)
      this.$emit('select', data)
    },
    handleAddFolder() {
      this.isEditFolder = false
      this.folderDialogTitle = '新建文件夹'
      this.folderForm = { id: null, name: '', parentId: null }
      this.folderDialogVisible = true
    },
    handleEditFolder(data) {
      this.isEditFolder = true
      this.folderDialogTitle = '编辑文件夹'
      this.folderForm = { id: data.id, name: data.name, parentId: data.parentId }
      this.folderDialogVisible = true
    },
    async handleDeleteFolder(data) {
      if (data.id === null) return
      try {
        await ElMessageBox.confirm(`确定要删除文件夹"${data.name}"吗？子节点将重分配到父级。`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
        const response = await deleteRssFolder(data.id)
        if (response && response.code === 200) {
          ElMessage.success('删除成功')
          this.loadTree()
          this.$emit('change')
        }
      } catch (error) {
        if (error !== 'cancel') {
          ElMessage.error('删除失败')
        }
      }
    },
    handleSaveFolder() {
      this.$refs.folderFormRef.validate(async (valid) => {
        if (!valid) return
        try {
          let response
          if (this.isEditFolder) {
            response = await updateRssFolder(this.folderForm)
          } else {
            response = await createRssFolder(this.folderForm)
          }
          if (response && response.code === 200) {
            ElMessage.success(this.isEditFolder ? '保存成功' : '创建成功')
            this.folderDialogVisible = false
            this.loadTree()
            this.$emit('change')
          } else {
            ElMessage.error(response.msg || '操作失败')
          }
        } catch (error) {
          ElMessage.error('操作失败')
        }
      })
    }
  }
}
</script>

<style scoped>
.folder-tree-selector {
  height: 100%;
}

.custom-tree-node {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  padding-right: 8px;
}

.tree-node-actions {
  display: none;
}

.custom-tree-node:hover .tree-node-actions {
  display: inline-flex;
}

.count-tag {
  margin-left: 4px;
}

.tree-footer {
  padding: 8px 16px;
  border-top: 1px solid #EBEEF5;
}
</style>
