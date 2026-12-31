<template>
  <div class="help-trigger right-menu-item hover-effect" @click="open">
    <i class="el-icon-question" />
    <el-dialog
      :visible.sync="visible"
      title="帮助文档"
      width="680px"
      append-to-body
      custom-class="help-doc-dialog"
    >
      <div class="help-doc">
        <section class="help-section">
          <h4>平台简介</h4>
          <p>SDP-ChroNet 染色质相互作用空间预测平台，基于 Shared Residual Dilated Units（SRDU）与 RC-SHINE 训练策略，用于预测转录因子 Motif 匹配位点之间的三维染色质相互作用概率。</p>
        </section>

        <section class="help-section">
          <h4>快速上手</h4>
          <ol>
            <li>登录系统后进入首页「染色质相互作用预测」工作台。</li>
            <li>上传 FASTA 格式的序列文件，按提示选择细胞系 / 模型参数。</li>
            <li>提交预测任务，等待状态更新并查看预测结果与置信度分析。</li>
            <li>可在「通知公告」中查看系统发布的通知与公告。</li>
          </ol>
        </section>

        <section class="help-section">
          <h4>账户与权限</h4>
          <ul>
            <li><strong>管理员（admin）</strong>：可访问系统管理、系统监控、系统工具等后台模块，维护用户、角色、菜单、字典及通知公告。</li>
            <li><strong>普通用户</strong>：可使用平台预测功能与个人中心，仅能查看已授权的菜单与操作。</li>
            <li>登录后可在右上角头像菜单进入「个人中心」修改资料、重置密码或锁定屏幕。</li>
          </ul>
        </section>

        <section class="help-section">
          <h4>常见问题</h4>
          <ul>
            <li><strong>上传文件失败？</strong>请确认文件为 FASTA 格式，且大小符合页面提示要求。</li>
            <li><strong>预测耗时较长？</strong>可在首页查看任务状态，预测完成后结果会自动展示。</li>
            <li><strong>看不到某个菜单？</strong>菜单与按钮由角色权限控制，请联系管理员分配对应角色。</li>
            <li><strong>密码过期或初始密码提示？</strong>按弹窗提示前往个人中心重置密码即可。</li>
          </ul>
        </section>
      </div>
      <span slot="footer" class="dialog-footer">
        <el-button type="primary" size="small" @click="visible = false">知道了</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
export default {
  name: 'HelpDoc',
  data() {
    return {
      visible: false
    }
  },
  methods: {
    open() {
      this.visible = true
    }
  }
}
</script>

<style lang="scss" scoped>
.help-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  i {
    font-size: 18px;
  }
}
</style>

<style lang="scss">
.help-doc-dialog {
  border-radius: 10px;

  .el-dialog__body {
    padding: 16px 24px 8px !important;
    max-height: 66vh;
    overflow-y: auto;
  }

  .help-doc {
    color: #1F2329;
    font-size: 13px;
    line-height: 1.75;
  }

  .help-section {
    padding: 12px 14px;
    margin-bottom: 12px;
    background: #F8F9FB;
    border: 1px solid #E8EAF0;
    border-radius: 8px;

    &:last-child {
      margin-bottom: 0;
    }

    h4 {
      margin: 0 0 6px;
      font-size: 14px;
      font-weight: 600;
      color: #1F2329;
      display: flex;
      align-items: center;

      &::before {
        content: '';
        width: 3px;
        height: 13px;
        margin-right: 8px;
        border-radius: 2px;
        background: #4F46E5;
      }
    }

    p {
      margin: 0;
      color: #646A73;
    }

    ol,
    ul {
      margin: 0;
      padding-left: 18px;
      color: #646A73;
    }

    li {
      margin: 3px 0;
    }

    strong {
      color: #1F2329;
      font-weight: 500;
    }
  }
}
</style>
