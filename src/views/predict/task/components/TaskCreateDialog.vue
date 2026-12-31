<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    width="640px"
    append-to-body
    :close-on-click-modal="false"
    @closed="resetState"
  >
    <!-- 第一步：选择细胞系 -->
    <div v-if="step === 0" class="cell-step">
      <p class="step-tip">请选择预测任务使用的细胞系</p>
      <div class="cell-grid">
        <div
          v-for="item in cellLines"
          :key="item"
          class="cell-card"
          :class="{ active: selectedCellLine === item }"
          @click="selectedCellLine = item"
        >
          <i class="el-icon-share" />
          <span class="cell-name">{{ item }}</span>
          <i v-if="selectedCellLine === item" class="el-icon-check cell-check" />
        </div>
      </div>
    </div>

    <!-- 第二步：填写任务信息 -->
    <div v-else class="form-step">
      <el-form ref="form" :model="form" label-width="88px" size="small">
        <el-form-item label="任务名称">
          <el-input
            v-model="form.taskName"
            :placeholder="defaultTaskName"
            maxlength="120"
            clearable
          />
          <div class="field-tip">不填写时默认为「{{ defaultTaskName }}」</div>
        </el-form-item>
        <el-form-item label="预测模型" required>
          <el-select v-model="form.modelId" placeholder="请选择预测模型" style="width: 100%">
            <el-option
              v-for="model in modelList"
              :key="model.modelId"
              :label="model.modelName"
              :value="model.modelId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="数据文件" required>
          <el-upload
            ref="upload"
            class="fasta-upload"
            drag
            :action="uploadUrl"
            :headers="uploadHeaders"
            :file-list="fileList"
            :limit="1"
            accept=".fasta,.fa"
            :before-upload="handleBeforeUpload"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :on-remove="handleUploadRemove"
            :on-exceed="handleExceed"
          >
            <i class="el-icon-upload" />
            <div class="el-upload__text">将 FASTA 文件拖到此处，或 <em>点击上传</em></div>
            <div slot="tip" class="el-upload__tip">仅支持 .fasta / .fa 格式的 FASTA 文件</div>
          </el-upload>
        </el-form-item>
      </el-form>
    </div>

    <div slot="footer" class="dialog-footer">
      <template v-if="step === 0">
        <el-button size="small" @click="dialogVisible = false">取 消</el-button>
        <el-button
          type="primary"
          size="small"
          :disabled="!selectedCellLine"
          :loading="nextLoading"
          @click="handleNext"
        >下一步</el-button>
      </template>
      <template v-else>
        <el-button size="small" :disabled="submitting" @click="dialogVisible = false">取 消</el-button>
        <el-button size="small" :loading="submitting" @click="submit('create')">创 建</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submit('predict')">创建并预测</el-button>
      </template>
    </div>
  </el-dialog>
</template>

<script>
import { getToken } from '@/utils/auth'
import { listModel } from '@/api/predict/model'
import { getTaskUuid, addTask, executeTask } from '@/api/predict/task'
import { CELL_LINES, DEFAULT_MODEL_NAME, buildDefaultTaskName, isValidFastaFileName } from '@/utils/predict'

export default {
  name: 'TaskCreateDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      step: 0,
      cellLines: CELL_LINES,
      selectedCellLine: '',
      modelList: [],
      form: {
        taskName: '',
        modelId: null
      },
      fileList: [],
      uploaded: null,
      pendingFileName: '',
      taskId: '',
      nextLoading: false,
      submitting: false,
      uploadUrl: process.env.VUE_APP_BASE_API + '/common/upload',
      uploadHeaders: {
        Authorization: 'Bearer ' + getToken()
      }
    }
  },
  computed: {
    dialogVisible: {
      get() {
        return this.visible
      },
      set(val) {
        this.$emit('update:visible', val)
      }
    },
    dialogTitle() {
      return this.step === 0 ? '新建任务 · 选择细胞系' : '新建任务 · 填写任务信息'
    },
    defaultTaskName() {
      return buildDefaultTaskName(this.selectedCellLine)
    }
  },
  methods: {
    async handleNext() {
      if (!this.selectedCellLine) {
        return
      }
      this.nextLoading = true
      try {
        if (!this.modelList.length) {
          const res = await listModel()
          this.modelList = (res && res.data) || []
          const defaultModel = this.modelList.find(m => m.modelName === DEFAULT_MODEL_NAME) || this.modelList[0]
          this.form.modelId = defaultModel ? defaultModel.modelId : null
        }
        if (!this.taskId) {
          const uuidRes = await getTaskUuid()
          this.taskId = (uuidRes && uuidRes.data) || ''
        }
        this.step = 1
      } catch (e) {
        // 模型列表或 UUID 获取失败时留在当前步骤，由请求拦截器提示错误
      } finally {
        this.nextLoading = false
      }
    },
    handleBeforeUpload(file) {
      if (!isValidFastaFileName(file.name)) {
        this.$alert('需要 FASTA 格式的文件（.fasta / .fa）', '文件格式错误', {
          type: 'warning',
          confirmButtonText: '知道了'
        })
        return false
      }
      this.pendingFileName = file.name
      return true
    },
    handleUploadSuccess(res, file) {
      if (res && res.code === 200) {
        this.uploaded = {
          url: res.url,
          fileName: res.originalFilename || this.pendingFileName || file.name
        }
      } else {
        this.uploaded = null
        this.$message.error((res && res.msg) || '文件上传失败')
      }
    },
    handleUploadError() {
      this.uploaded = null
      this.$message.error('文件上传失败，请重试')
    },
    handleUploadRemove() {
      this.uploaded = null
      this.fileList = []
    },
    handleExceed() {
      this.$message.warning('一次只能上传一个文件，请先移除已选文件')
    },
    buildPayload() {
      const name = (this.form.taskName || '').trim()
      return {
        taskId: this.taskId,
        taskName: name || this.defaultTaskName,
        cellLine: this.selectedCellLine,
        modelId: this.form.modelId,
        fileName: this.uploaded.fileName,
        fileUrl: this.uploaded.url
      }
    },
    async submit(mode) {
      if (this.submitting) {
        return
      }
      if (!this.form.modelId) {
        this.$message.warning('请选择预测模型')
        return
      }
      if (!this.uploaded || !this.uploaded.url) {
        this.$message.warning('请上传 FASTA 文件')
        return
      }
      this.submitting = true
      try {
        const res = await addTask(this.buildPayload())
        const taskId = (res && res.data && res.data.taskId) || this.taskId
        if (mode === 'predict') {
          await executeTask(taskId)
          this.$message.success('任务已创建并开始预测')
        } else {
          this.$message.success('任务创建成功')
        }
        this.$emit('success')
        this.dialogVisible = false
      } catch (e) {
        // 失败时保留 taskId，重试仍使用同一 UUID 由后端幂等处理
      } finally {
        this.submitting = false
      }
    },
    resetState() {
      this.step = 0
      this.selectedCellLine = ''
      this.form = { taskName: '', modelId: null }
      this.fileList = []
      this.uploaded = null
      this.pendingFileName = ''
      this.taskId = ''
      this.nextLoading = false
      this.submitting = false
      this.$nextTick(() => {
        if (this.$refs.upload) {
          this.$refs.upload.clearFiles()
        }
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.step-tip {
  margin: 0 0 14px;
  font-size: 13px;
  color: var(--text-secondary);
}

.cell-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 8px;
}

.cell-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px 10px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
  transition: border-color .18s, background-color .18s, color .18s;
  color: var(--text-secondary);

  i {
    font-size: 22px;
  }

  .cell-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--text-primary);
  }

  &:hover {
    border-color: #cfcbf7;
    background: #fafaff;
  }

  &.active {
    border-color: var(--color-primary);
    background: var(--color-primary-light);
    color: var(--color-primary);

    .cell-name {
      color: var(--color-primary);
    }
  }

  .cell-check {
    position: absolute;
    top: 8px;
    right: 8px;
    font-size: 14px;
  }
}

.field-tip {
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-placeholder);
}

.fasta-upload ::v-deep .el-upload-dragger {
  width: 100%;
  padding: 20px 10px;
  border-radius: 8px;
  border-color: var(--border-color);
  background: #fbfbfd;

  &:hover {
    border-color: var(--color-primary);
  }
}

.fasta-upload ::v-deep .el-upload {
  width: 100%;
}

.dialog-footer {
  text-align: right;
}
</style>
