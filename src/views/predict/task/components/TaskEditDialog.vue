<template>
  <el-dialog
    title="编辑任务"
    :visible.sync="dialogVisible"
    width="480px"
    append-to-body
    :close-on-click-modal="false"
    @closed="resetState"
  >
    <el-form ref="form" :model="form" label-width="88px" size="small">
      <el-form-item label="任务名称" required>
        <el-input v-model="form.taskName" maxlength="120" placeholder="请输入任务名称" clearable />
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
    </el-form>
    <div slot="footer" class="dialog-footer">
      <el-button size="small" :disabled="submitting" @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" size="small" :loading="submitting" @click="submit">确 定</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { listModel } from '@/api/predict/model'
import { updateTask } from '@/api/predict/task'

export default {
  name: 'TaskEditDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    task: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      modelList: [],
      form: {
        taskId: '',
        taskName: '',
        modelId: null
      },
      submitting: false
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
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.initData()
      }
    }
  },
  methods: {
    async initData() {
      this.form = {
        taskId: this.task.taskId,
        taskName: this.task.taskName,
        modelId: this.task.modelId
      }
      if (!this.modelList.length) {
        try {
          const res = await listModel()
          this.modelList = (res && res.data) || []
        } catch (e) {
          this.modelList = []
        }
      }
    },
    async submit() {
      if (this.submitting) {
        return
      }
      if (!this.form.taskName || !this.form.taskName.trim()) {
        this.$message.warning('请输入任务名称')
        return
      }
      if (!this.form.modelId) {
        this.$message.warning('请选择预测模型')
        return
      }
      this.submitting = true
      try {
        await updateTask({
          taskId: this.form.taskId,
          taskName: this.form.taskName.trim(),
          modelId: this.form.modelId
        })
        this.$message.success('任务修改成功')
        this.$emit('success')
        this.dialogVisible = false
      } catch (e) {
        // 错误提示由请求拦截器统一处理
      } finally {
        this.submitting = false
      }
    },
    resetState() {
      this.form = { taskId: '', taskName: '', modelId: null }
      this.submitting = false
    }
  }
}
</script>

<style lang="scss" scoped>
.dialog-footer {
  text-align: right;
}
</style>
