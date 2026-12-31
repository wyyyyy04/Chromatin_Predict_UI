<template>
  <div class="app-container node-page">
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
          <span class="node-name">{{ scope.row.name }}</span>
        </template>
      </el-table-column>
      <el-table-column label="部署模型" prop="modelName" min-width="130" align="center" />
      <el-table-column label="节点地址" prop="address" min-width="160" align="center">
        <template slot-scope="scope">
          <span class="mono">{{ scope.row.address }}</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="120" align="center">
        <template slot-scope="scope">
          <span class="node-status" :class="'status-' + scope.row.status">
            <i class="status-dot" />{{ statusLabel(scope.row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="GPU 占用" width="130" align="center">
        <template slot-scope="scope">
          <div class="usage-cell">
            <span>{{ scope.row.gpuUsage }}%</span>
            <div class="usage-bar">
              <span :style="{ width: scope.row.gpuUsage + '%' }" />
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="显存占用" prop="memoryUsage" width="130" align="center" />
      <el-table-column label="更新时间" prop="updateTime" width="170" align="center" />
    </el-table>
  </div>
</template>

<script>
// TODO 节点状态初始阶段使用 mock 数据，后续接入后端节点状态接口后替换
const MOCK_NODES = [
  {
    nodeId: 'node-01',
    name: '计算节点 01',
    modelName: 'SDP-ChroNet',
    address: '10.0.0.11:8080',
    status: 'active',
    gpuUsage: 12,
    memoryUsage: '4.2 / 24 GB',
    updateTime: '2026-12-31 10:20:00'
  },
  {
    nodeId: 'node-02',
    name: '计算节点 02',
    modelName: 'SDP-BERT',
    address: '10.0.0.12:8080',
    status: 'busy',
    gpuUsage: 86,
    memoryUsage: '20.6 / 24 GB',
    updateTime: '2026-12-31 10:19:30'
  },
  {
    nodeId: 'node-03',
    name: '计算节点 03',
    modelName: 'SDP-MATT',
    address: '10.0.0.13:8080',
    status: 'maintenance',
    gpuUsage: 0,
    memoryUsage: '0 / 24 GB',
    updateTime: '2026-12-30 18:00:00'
  }
]

const STATUS_MAP = {
  active: { label: '活跃' },
  busy: { label: '繁忙' },
  maintenance: { label: '停止维护' }
}

export default {
  name: 'PredictNode',
  data() {
    return {
      nodeList: MOCK_NODES
    }
  },
  computed: {
    statusSummary() {
      return ['active', 'busy', 'maintenance'].map(status => ({
        status,
        label: STATUS_MAP[status].label,
        count: this.nodeList.filter(item => item.status === status).length
      }))
    }
  },
  methods: {
    statusLabel(status) {
      return (STATUS_MAP[status] && STATUS_MAP[status].label) || '未知'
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

  .dot-active {
    background: #16A34A;
  }

  .dot-busy {
    background: #D97706;
  }

  .dot-maintenance {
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
