import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildReportIcons } from './report-icons.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default (options = {}) => {
  return {
    name: 'vuepress-plugin-stats',
    clientConfigFile: path.resolve(__dirname, './client/config.js').split(path.sep).join('/'),
    define: {
      __STATS_WORKER_URL__: JSON.stringify(options.workerUrl || '')
    },
    async onInitialized(app) {
        await app.writeTemp('stats/report-icons.svg', buildReportIcons())
        const map = {}
        const tags = {}
        for (const page of app.pages) {
            if (page.title) {
                map[page.path] = page.title
                const values = [page.frontmatter?.tags ?? page.frontmatter?.tag].flat()
                    .filter(tag => typeof tag === 'string' && tag.trim())
                    .map(tag => tag.trim())
                if (values.length) tags[page.path] = [...new Set(values)]
            }
        }
        await app.writeTemp('stats/page-map.js', `export const pageMap = ${JSON.stringify(map)}\nexport const pageTags = ${JSON.stringify(tags)}`)
    },
    alias: (app) => ({
        '@theme/Posts/VPPostItem.vue': path.resolve(__dirname, './client/overrides/VPPostItem.vue'),
        '@stats/StatsAccess.vue': path.resolve(__dirname, './client/components/StatsAccess.vue'),
        '@stats/StatsPage.vue': path.resolve(__dirname, './client/components/StatsPage.vue'),
        '@stats/StatsDashboard.vue': path.resolve(__dirname, './client/components/StatsDashboard.vue'),
        '@stats/report-icons.svg': app.dir.temp('stats/report-icons.svg'),
        '@stats/page-map': app.dir.temp('stats/page-map.js')
    })
  }
}
