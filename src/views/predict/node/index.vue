<template>
  <div class="app-container node-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="page-title">服务器节点</h2>
        <p class="page-subtitle">模型部署节点运行状态一览（活跃 / 繁忙 / 停止维护）</p>
      </div>
      <div class="node-summary">
        <span v-for="item in statusSummary" :key="item.status" class="summary-item">
          <i class="summary-dot" :class="'dot-' + item.status" />
          {{ item.label }} {{ item.count }}
        </span>
      </div>
    </div>

    <el-table :data="nodeList">
      <el-table-column label="节点名称" min-width="150" align="center">
        <template slot-scope="scope">
          <span class="node-name">{{ scope.row.nodeName }}</span>
        </template>
      </el-table-column>
      <el-table-column label="节点地址" prop="nodeAddress" min-width="150" align="center">
        <template slot-scope="scope">
          <span class="mono">{{ scope.row.nodeAddress || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="部署模型" min-width="220" align="center">
        <template slot-scope="scope">
          <template v-if="scope.row.models && scope.row.models.length">
            <el-tag
              v-for="model in scope.row.models"
              :key="model.modelId"
              size="mini"
              class="model-tag"
            >{{ model.modelName }}</el-tag>
          </template>
          <span v-else class="muted">--</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120" align="center">
        <template slot-scope="scope">
          <span class="node-status" :class="getNodeStatusClass(scope.row.status)">
            <i class="status-dot" />{{ getNodeStatusLabel(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="GPU 占用" width="130" align="center">
        <template slot-scope="scope">
          <div class="usage-cell">
            <span>{{ scope.row.gpuUsage || 0 }}%</span>
            <div class="usage-bar">
              <span :style="{ width: (scope.row.gpuUsage || 0) + '%' }" />
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="显存占用" prop="memoryUsage" width="130" align="center">
        <template slot-scope="scope">
          <span>{{ scope.row.memoryUsage || '--' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="更新时间" prop="updateTime" width="170" align="center" />
      <el-table-column v-if="isAdmin" label="操作" width="130" align="center" fixed="right">
        <template slot-scope="scope">
          <el-dropdown size="mini" @command="status => handleStatusChange(scope.row, status)">
            <el-button size="mini" type="text" icon="el-icon-edit">修改状态</el-button>
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item
                v-for="item in statusOptions"
                :key="item.value"
                :command="item.value"
                :disabled="scope.row.status === item.value"
              >{{ item.label }}</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script>
import { listNode, updateNodeStatus } from '@/api/predict/node'
import {
  NODE_STATUS,
  NODE_STATUS_OPTIONS,
  getNodeStatusLabel,
  getNodeStatusClass
} from '@/utils/predict'
import { checkRole } from '@/utils/permission'

export default {
  name: 'PredictNode',
  data() {
    return {
      loading: false,
      nodeList: [],
      statusOptions: NODE_STATUS_OPTIONS
    }
  },
  computed: {
    isAdmin() {
      return checkRole(['admin'])
    },
    statusSummary() {
      return Object.keys(NODE_STATUS).map(status => ({
        status,
        label: NODE_STATUS[status].label,
        count: this.nodeList.filter(item => item.status === status).length
      }))
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getNodeStatusLabel,
    getNodeStatusClass,
    getList() {
      this.loading = true
      listNode().then(res => {
        this.nodeList = (res && res.data) || []
      }).catch(() => {
        this.nodeList = []
      }).finally(() => {
        this.loading = false
      })
    },
    handleStatusChange(row, status) {
      if (row.status === status) {
        return
      }
      const label = getNodeStatusLabel(status)
      this.$confirm('确定将节点「' + row.nodeName + '」状态修改为「' + label + '」吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return updateNodeStatus({ nodeId: row.nodeId, status: status })
      }).then(() => {
        this.$message.success('节点状态修改成功')
        this.getList()
      }).catch(() => {})
    }
  }
}
</script>

<style lang="scss" scoped>
.node-page {
  .page-header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 16px;
  }

  .page-title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--text-primary);
  }

  .page-subtitle {
    margin: 6px 0 0;
    font-size: 13px;
    color: var(--text-secondary);
  }

  .node-summary {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
  }

  .summary-item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--text-secondary);
  }

  .summary-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;
  }

  .dot-0 {
    background: #16A34A;
  }

  .dot-1 {
    background: #D97706;
  }

  .dot-2 {
    background: #8F959E;
  }

  .node-name {
    font-weight: 500;
    color: var(--text-primary);
  }

  .mono {
    font-family: Consolas, 'SFMono-Regular', Menlo, monospace;
    font-size: 12px;
    color: var(--text-secondary);
  }

  .model-tag {
    margin: 2px 3px;
    background: var(--color-primary-light);
    border-color: transparent;
    color: var(--color-primary);
  }

  .muted {
    color: var(--text-placeholder);
  }

  .usage-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: var(--text-primary);
  }

  .usage-bar {
    width: 70px;
    height: 4px;
    border-radius: 2px;
    background: var(--bg-page);
    overflow: hidden;

    span {
      display: block;
      height: 100%;
      border-radius: 2px;
      background: var(--color-primary);
    }
  }
}

.node-status {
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

  &.status-active {
    color: #16A34A;
    background: #ECFDF3;
  }

  &.status-busy {
    color: #D97706;
    background: #FFF7E6;
  }

  &.status-maintenance {
    color: #646A73;
    background: #F5F6FA;
  }
}
</style>
