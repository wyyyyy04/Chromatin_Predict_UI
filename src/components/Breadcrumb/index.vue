<template>
  <el-breadcrumb class="app-breadcrumb" separator="/">
    <el-breadcrumb-item v-if="moduleTitle" class="crumb-module">
      <span class="crumb-text">{{ moduleTitle }}</span>
    </el-breadcrumb-item>
    <el-breadcrumb-item class="crumb-current">
      <span class="crumb-text" :title="pageTitle">{{ pageTitle }}</span>
    </el-breadcrumb-item>
  </el-breadcrumb>
</template>

<script>
export default {
  name: 'Breadcrumb',
  data() {
    return {
      moduleTitle: '',
      pageTitle: ''
    }
  },
  watch: {
    $route(route) {
      if (route.path.startsWith('/redirect/')) {
        return
      }
      this.getBreadcrumb()
    }
  },
  created() {
    this.getBreadcrumb()
  },
  methods: {
    getBreadcrumb() {
      const route = this.$route
      let module = ''
      let page = ''

      if (route.name === 'PredictTaskDetail') {
        // 详情页：左侧导航标题 / 任务ID
        module = (route.meta && route.meta.module) || '预测工作台'
        page = route.params.taskId || (route.meta && route.meta.title) || '任务详情'
      } else {
        const matched = route.matched.filter(item => item.meta && item.meta.title && item.meta.breadcrumb !== false)
        if (matched.length) {
          page = matched[matched.length - 1].meta.title
          module = (route.meta && route.meta.module) || matched[0].meta.title
        } else {
          page = (route.meta && route.meta.title) || ''
          module = (route.meta && route.meta.module) || ''
        }
      }

      // 一级菜单页面模块名与当前页相同，只展示当前页
      if (module === page) {
        module = ''
      }
      this.moduleTitle = module
      this.pageTitle = page
    }
  }
}
</script>

<style lang="scss" scoped>
.app-breadcrumb.el-breadcrumb {
  display: inline-flex;
  align-items: center;
  height: 56px;
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;

  .crumb-module {
    flex-shrink: 0;
  }

  .crumb-current {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;

    .crumb-text {
      display: inline-block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: bottom;
    }
  }

  .crumb-module ::v-deep .el-breadcrumb__inner {
    color: var(--text-secondary);
    font-weight: 400;
  }

  .crumb-current ::v-deep .el-breadcrumb__inner {
    color: var(--ui-ink);
    font-weight: 600;
  }

  ::v-deep .el-breadcrumb__separator {
    margin: 0 8px;
    color: #C0C4CC;
    font-weight: 400;
  }
}
</style>
