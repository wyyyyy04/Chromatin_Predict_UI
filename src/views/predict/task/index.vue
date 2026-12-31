<template>
  <div class="app-container task-page">
    <el-form
      :model="queryParams"
      ref="queryForm"
      size="small"
      :inline="true"
      v-show="showSearch"
      label-width="68px"
      class="filter-form"
    >
      <el-form-item label="任务名称" prop="taskName">
        <el-input
          v-model="queryParams.taskName"
          placeholder="请输入任务名称"
          clearable
          style="width: 210px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="细胞系" prop="cellLine">
        <el-select v-model="queryParams.cellLine" placeholder="全部细胞系" clearable style="width: 150px">
          <el-option v-for="item in cellLines" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部状态" clearable style="width: 140px">
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 240px"
          value-format="yyyy-MM-dd"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-toolbar">
      <div class="toolbar-title">
        <span>预测任务</span>
        <span class="toolbar-count">共 {{ total }} 条</span>
      </div>
      <el-button
        type="primary"
        icon="el-icon-plus"
        size="mini"
        v-hasPermi="['chromatin:task:add']"
        @click="openCreate"
      >新建任务</el-button>
    </div>

    <el-table v-loading="loading" :data="taskList" @row-click="handleRowClick">
      <el-table-column label="任务 ID" min-width="200" align="center">
        <template slot-scope="scope">
          <a class="task-link mono" @click.stop="goDetail(scope.row)">{{ scope.row.taskId }}</a>
        </template>
      </el-table-column>
      <el-table-column label="任务名称" prop="taskName" min-width="190" :show-overflow-tooltip="true" align="center" />
      <el-table-column label="细胞系" prop="cellLine" width="90" align="center" />
      <el-table-column label="预测模型" prop="modelName" width="130" align="center" />
      <el-table-column label="状态" width="105" align="center">
        <template slot-scope="scope">
          <span class="status-pill" :class="getTaskStatusClass(scope.row.status)">
            <i class="status-dot" />{{ getTaskStatusLabel(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="createTime" width="165" align="center" />
      <el-table-column label="创建人" prop="createBy" width="110" align="center" />
      <el-table-column label="操作" width="190" align="center" fixed="right" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <div class="row-actions" @click.stop>
            <el-button
              v-if="canExecute(scope.row)"
              size="mini"
              type="text"
              icon="el-icon-video-play"
              v-hasPermi="['chromatin:task:execute']"
              @click="handleExecute(scope.row)"
            >执行</el-button>
            <el-button
              v-if="scope.row.status === '1'"
              size="mini"
              type="text"
              icon="el-icon-switch-button"
              v-hasPermi="['chromatin:task:cancel']"
              @click="handleCancel(scope.row)"
            >终止</el-button>
            <el-dropdown size="mini" @command="command => handleCommand(command, scope.row)">
              <el-button size="mini" type="text" icon="el-icon-d-arrow-right">更多</el-button>
              <el-dropdown-menu slot="dropdown">
                <el-dropdown-item
                  command="edit"
                  icon="el-icon-edit"
                  :disabled="!canEdit(scope.row)"
                  v-hasPermi="['chromatin:task:edit']"
                >编辑</el-dropdown-item>
                <el-dropdown-item
                  command="delete"
                  icon="el-icon-delete"
                  :disabled="scope.row.status === '1'"
                  v-hasPermi="['chromatin:task:remove']"
                >删除</el-dropdown-item>
              </el-dropdown-menu>
            </el-dropdown>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList()"
    />

    <task-create-dialog :visible.sync="createVisible" @success="handleSuccess" />
    <task-edit-dialog :visible.sync="editVisible" :task="currentTask" @success="handleSuccess" />
  </div>
</template>

<script>
import { listTask, executeTask, cancelTask, delTask } from '@/api/predict/task'
import {
  CELL_LINES,
  TASK_STATUS_OPTIONS,
  getTaskStatusLabel,
  getTaskStatusClass
} from '@/utils/predict'
import TaskCreateDialog from './components/TaskCreateDialog'
import TaskEditDialog from './components/TaskEditDialog'

export default {
  name: 'PredictTask',
  components: { TaskCreateDialog, TaskEditDialog },
  data() {
    return {
      loading: true,
      showSearch: true,
      total: 0,
      taskList: [],
      dateRange: [],
      cellLines: CELL_LINES,
      statusOptions: TASK_STATUS_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        taskName: undefined,
        cellLine: undefined,
        status: undefined
      },
      createVisible: false,
      editVisible: false,
      currentTask: {},
      pollTimer: null
    }
  },
  created() {
    this.getList()
  },
  beforeDestroy() {
    this.clearPolling()
  },
  methods: {
    getTaskStatusLabel,
    getTaskStatusClass,
    getList(silent) {
      if (!silent) {
        this.loading = true
      }
      const params = { ...this.queryParams }
      if (this.dateRange && this.dateRange.length === 2) {
        params.params = {
          beginTime: this.dateRange[0],
          endTime: this.dateRange[1]
        }
      }
      listTask(params).then(res => {
        this.taskList = res.rows || []
        this.total = res.total || 0
        this.syncPolling()
      }).catch(() => {
        // 错误提示由请求拦截器处理
      }).finally(() => {
        this.loading = false
      })
    },
    syncPolling() {
      const hasRunning = this.taskList.some(item => item.status === '1')
      if (hasRunning && !this.pollTimer) {
        this.pollTimer = setInterval(() => {
          this.getList(true)
        }, 2000)
      } else if (!hasRunning) {
        this.clearPolling()
      }
    },
    clearPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.dateRange = []
      this.handleQuery()
    },
    openCreate() {
      this.createVisible = true
    },
    handleSuccess() {
      this.getList()
    },
    canExecute(row) {
      return row.status === '0' || row.status === '2'
    },
    canEdit(row) {
      return row.status === '0' || row.status === '2'
    },
    goDetail(row) {
      this.$router.push({ path: '/predict/task-detail/' + row.taskId })
    },
    handleRowClick(row, column) {
      if (column && column.label === '操作') {
        return
      }
      const selection = window.getSelection ? window.getSelection().toString() : ''
      if (selection) {
        return
      }
      this.goDetail(row)
    },
    handleCommand(command, row) {
      if (command === 'edit') {
        if (!this.canEdit(row)) {
          this.$message.warning('仅待执行或已完成的任务可以编辑')
          return
        }
        this.currentTask = row
        this.editVisible = true
      } else if (command === 'delete') {
        if (row.status === '1') {
          this.$message.warning('进行中的任务不可删除，请先终止任务')
          return
        }
        this.handleDelete(row)
      }
    },
    handleExecute(row) {
      executeTask(row.taskId).then(() => {
        this.$message.success('任务已开始执行')
        this.getList()
      }).catch(() => {})
    },
    handleCancel(row) {
      this.$confirm('确定终止该进行中的任务吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return cancelTask(row.taskId)
      }).then(() => {
        this.$message.success('任务已终止')
        this.getList()
      }).catch(() => {})
    },
    handleDelete(row) {
      this.$confirm('确认删除任务「' + row.taskName + '」吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return delTask(row.taskId)
      }).then(() => {
        this.$message.success('删除成功')
        this.getList()
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.task-page {
  .filter-form {
    margin-bottom: 4px;
  }

  .table-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .toolbar-title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .toolbar-count {
    font-size: 12px;
    font-weight: 400;
    color: var(--text-secondary);
  }

  .task-link {
    color: var(--color-primary);
    cursor: pointer;
    font-weight: 500;

    &:hover {
      color: var(--color-primary-hover);
    }
  }

  .mono {
    font-family: Consolas, 'SFMono-Regular', Menlo, monospace;
    letter-spacing: .2px;
  }

  ::v-deep .el-table__body-wrapper .el-table__row {
    cursor: pointer;
  }

  .row-actions {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 9px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    display: inline-block;
  }

  &.status-pending {
    color: #646A73;
    background: #F5F6FA;
  }

  &.status-running {
    color: #4F46E5;
    background: #F0EEFF;
  }

  &.status-finished {
    color: #16A34A;
    background: #ECFDF3;
  }

  &.status-canceled {
    color: #8F959E;
    background: #F5F6FA;
  }
}
</style>
