<template>
  <section ref="dashboard" class="stats-dashboard stats-overview" :class="{ 'stats-english': isEnglish }" :aria-label="pick('网站访问数据', 'Site traffic data')">
    <section class="filter-card" :aria-label="pick('选择统计范围', 'Select a time range')">
      <div class="filter-controls">
        <div class="period-switch" role="group" :aria-label="pick('快捷时间范围', 'Quick time ranges')">
          <button v-for="period in periods" :key="period.value" type="button" :class="{ active: currentPeriod === period.value }"
            :aria-pressed="currentPeriod === period.value" :disabled="loading" @click="fetchStats(period.value)">{{ period.label }}</button>
          <button type="button" :aria-expanded="customOpen" aria-controls="stats-custom-range" :aria-pressed="isCustomMode"
            @click="customOpen = !customOpen"><svg class="calendar-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4M16.5 3v4M3 10h18"/></svg>{{ pick('自定义', 'Custom') }}</button>
        </div>
        <div class="toolbar-meta">
          <time v-if="lastUpdated" :datetime="lastUpdated.toISOString()">{{ pick('更新于', 'Updated') }} {{ lastUpdatedLabel }}</time>
          <button type="button" class="icon-button" :disabled="loading" :aria-label="pick('刷新统计数据', 'Refresh statistics')"
            :title="pick('刷新统计数据', 'Refresh statistics')" @click="refreshCurrent"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ spinning: loading }" aria-hidden="true">
              <path d="M20 11a8 8 0 1 0-2.1 6.4M20 5v6h-6" />
            </svg></button>
          <button type="button" class="icon-button stats-logout" @click="emit('logout')"
            :title="pick('退出登录', 'Sign out')" :aria-label="pick('退出登录', 'Sign out')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m7-13 5 5-5 5m5-5H9" />
            </svg>
          </button>
        </div>
      </div>
      <form v-show="customOpen" id="stats-custom-range" class="date-picker-group" @submit.prevent="fetchCustom">
        <label><span>{{ pick('开始日期', 'Start date') }}</span><input v-model="startDate" type="date" :max="maxDate" /></label>
        <label><span>{{ pick('结束日期', 'End date') }}</span><input v-model="endDate" type="date" :max="maxDate" /></label>
        <button type="submit" class="query-button" :disabled="loading || !startDate || !endDate">{{ pick('查询', 'Apply') }}</button>
      </form>
    </section>

    <div v-if="error && hasLoaded" class="inline-notice" role="alert">
      <p>{{ error }} {{ pick('仍显示上次成功的数据。', 'Showing the last successful report.') }}</p>
    </div>

    <section v-if="loading && !hasLoaded" class="loading-state" aria-live="polite">
      <div class="loading-heading">
        <span class="loading-mark" aria-hidden="true" />
        <div>
          <strong>{{ pick('正在汇总访问数据', 'Aggregating traffic data') }}</strong>
          <span>{{ pick('连接统计服务并生成图表…', 'Connecting to the statistics service and generating charts…') }}</span>
        </div>
      </div>
    </section>

    <section v-else-if="error && !hasLoaded" class="error-state" role="alert">
      <span class="error-icon" aria-hidden="true">!</span>
      <div>
        <h2>{{ pick('统计服务暂时不可用', 'Statistics service temporarily unavailable') }}</h2>
        <p>{{ error }}</p>
      </div>
      <button type="button" class="secondary-button" @click="refreshCurrent">{{ pick('重新请求', 'Try again') }}</button>
    </section>

    <div v-else-if="hasLoaded" class="stats-content" :class="{ 'is-refreshing': loading, 'long-sources': sourceDomains.length > 7 }">
      <section class="traffic-panel chart-card overview-card trend-card" :class="{ wide: !pageDriver }"
        :style="{ '--actual': chartTheme.actual, '--forecast': chartTheme.forecast, '--prior': chartTheme.muted }"
        aria-labelledby="stats-total-title">
        <div class="traffic-heading">
          <div class="total-panel" aria-live="polite">
            <div class="headline-top">
              <h2 id="stats-total-title">{{ pick('去重浏览量', 'Deduped views') }}</h2>
              <span class="range-badge">{{ currentPeriod === 'today' ? pick('截至 ' + todayCutoff, 'Until ' + todayCutoff) : reportRangeLabel }}</span>
            </div>
            <div class="total-value"><strong>{{ formattedTotal }}</strong></div>
          </div>
          <div v-if="comparisonSummary" class="period-comparison">
            <div class="headline-top">
              <span>{{ comparisonBasis }}</span>
              <span class="previous-value">{{ formatCount(comparisonSummary.previous) }}</span>
            </div>
            <div class="change-value" :class="comparisonSummary.tone">
              <strong>{{ comparisonSummary.label }}</strong>
              <span v-if="comparisonSummary.percent" class="rate">{{ comparisonSummary.percent }}</span>
            </div>
          </div>
          <p v-else-if="currentPeriod === 'today'" class="comparison-note">
            {{ awaitingFirstHour ? pick('首个小时尚未结束', 'First hour in progress') : pick('暂无昨天同期数据', 'No matching data for yesterday') }}
          </p>
          <div v-if="trendPointCount" class="time-section">
            <span class="chart-badge">{{ trendDescription }}</span>
            <div class="time-inspector">
                <button type="button" :disabled="readoutIndex <= 0"
                  :aria-label="pick('上一个时段', 'Previous time slot')" @click="setReadout(readoutIndex - 1)"><svg class="nav-mark" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
                <label>
                  <select :aria-label="pick('查看时段', 'Select a time slot')" :value="readoutIndex" @change="setReadout(Number($event.target.value))">
                    <option v-for="(_, i) in trendPointCount" :key="i" :value="i">{{ readoutLabel(i) }}</option>
                  </select>
                </label>
                <button type="button" :disabled="readoutIndex >= trendPointCount - 1"
                  :aria-label="pick('下一个时段', 'Next time slot')" @click="setReadout(readoutIndex + 1)"><svg class="nav-mark" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button>
              </div>
          </div>
        </div>
        <div class="trend-header">
          <div class="chart-heading trend-heading">
            <h3 id="trend-title">{{ pick('访问趋势', 'Traffic trend') }}</h3>
            <div v-if="trendModes.length > 1" class="period-switch mode-switch" role="group"
              :aria-label="pick('趋势视图', 'Trend view')">
              <button v-for="mode in trendModes" :key="mode.key" type="button"
                :aria-pressed="mode.key === trendMode" :data-mode="mode.key"
                @click="chooseTrend(mode.key)">{{ mode.name }}</button>
            </div>
          </div>
          <div v-if="selectedChange" class="change-readout" aria-live="polite">
            <span>{{ currentPeriod === 'today' ? pick('今天','Today') : pick('本期','Current') }} <b>{{ formatCount(selectedChange.current) }}</b></span>
            <span>{{ currentPeriod === 'today' ? pick('昨天','Yesterday') : selectedChange.priorLabel }} <b>{{ formatCount(selectedChange.previous) }}</b></span>
            <strong :class="selectedChange.delta < 0 ? 'falling' : selectedChange.delta > 0 ? 'rising' : ''">{{ signedCount(selectedChange.delta) }}</strong>
          </div>
          <div v-else class="series-key" role="group" :aria-label="pick('趋势图图例和所选时段读数', 'Trend legend and selected values')">
            <button v-for="item in readoutMetrics" :key="item.key" type="button"
              :class="'key-' + item.key" :aria-pressed="!item.hidden" :disabled="!item.hidden && readoutMetrics.filter(line => !line.hidden).length === 1"
              :title="item.key === 'forecast' ? pick('按今天已过时段与昨天同期的比例估算', 'Scales yesterday by today’s pace so far')
                : item.key === 'previous' && currentPeriod === 'today' && todayChart.completePrior
                  ? pick('灰色虚线显示昨天全天，数字为所选时段的浏览量', 'Full day yesterday, with the selected interval’s value') : undefined"
              @click="toggleTrendSeries(item.key)">
              <i aria-hidden="true" />{{ item.label }}
              <strong v-if="!item.hidden" :data-readout="item.key">{{ item.value === null ? '—' : formatCount(item.value) }}</strong>
            </button>
              </div>
        </div>
          <div class="chart-container line-chart-height" :class="{ 'change-height': changeView || chartNotes.length }" :data-mode="trendMode"
            :data-series-total="graphTotal" :data-series-slots="trendPointCount"
            :data-series-first="changeView ? changes.rows[0].label : lineChartData.labels[0]"
            :data-series-last="changeView ? changes.rows.at(-1).label : lineChartData.labels.at(-1)" :data-series-yesterday-full="currentPeriod === 'today' && todayChart.completePrior" :data-series-forecast="!changeView && lineChartData.datasets.some(set => set.forecastStart != null)">
            <Bar v-if="changeView" ref="trendCanvas" :data="barData" :options="barOptions" :plugins="barPlugins"
              :aria-label="pick('已完成时段较同期的净增减。可选择时段查看浏览量。', 'Change by completed interval. Select one to inspect its counts.')" />
            <Line v-else-if="trendPointCount" :key="trendMode" ref="trendCanvas" :data="lineChartData" :options="lineOptions" :plugins="trendPlugins"
              :aria-label="pick('访问趋势。使用图表上方的时间选择器读取数值。', 'Traffic trend. Use the time selector above to read individual values.')" />
            <p v-else class="movement-empty">{{ pick('当前范围暂无实测。', 'No measured values in this range.') }}</p>
          </div>
          <div v-if="changeView || chartNotes.length" class="change-summary">
            <span v-if="changeView" class="gross-change">
              <i class="positive" />{{ pick('增加', 'Gained') }} <b>{{ formatCount(changes.gain) }}</b>
              <i class="negative" />{{ pick('减少', 'Lost') }} <b>{{ formatCount(Math.abs(changes.loss)) }}</b>
            </span>
            <span v-else class="gross-change gap-readout" aria-live="polite">
              <template v-if="selectedGap !== null">
                {{ pick('累计差额', 'Cumulative gap') }}
                <strong :class="changeTone(selectedGap)">{{ signedCount(selectedGap) }}</strong>
              </template>
              <template v-else>{{ pick('所选时间暂无实测', 'Not yet observed') }}</template>
            </span>
            <button v-for="note in chartNotes" :key="note.key" type="button"
              :class="changeTone(note.row.delta)"
              :aria-pressed="readoutIndex === note.row.index" @click="setReadout(note.row.index)">
              <span>{{ note.name }}</span> {{ changeDate(note.row) }} <b>{{ signedCount(note.row.delta) }}</b>
            </button>
          </div>
      </section>
      <section v-if="pageDriver" class="chart-card movement-card" aria-labelledby="movement-title">
        <div class="card-title">
          <h2 id="movement-title"><svg class="section-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 15 6-6 4 4 8-8M15 5h6v6M3 20h18"/></svg>{{ pick('文章涨跌', 'Article changes') }}</h2>
          <div class="break-link">
            <span>{{ comparisonBasis }}</span>
            <button v-if="waterfall" type="button" class="open-breakdown" aria-haspopup="dialog" @click="openWaterfall(pageDriver.path)">
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16V4m0 12h16"/><path d="M5 7h5m0 3h5m-9 3h6" stroke-width="2.4"/></svg>{{ pick('看拆分', 'Breakdown') }}
            </button>
          </div>
        </div>
        <div class="article-change" :class="pageDriver.delta > 0 ? 'positive' : 'negative'">
          <div class="delta-stat">
            <span>{{ pick('变化最大', 'Biggest change') }}</span>
            <strong :class="pageDriver.delta > 0 ? 'rising' : 'falling'">{{ signedCount(pageDriver.delta) }}</strong>
            <span class="from-to">{{ formatCount(pageDriver.previous) }} → {{ formatCount(pageDriver.current) }}</span>
          </div>
          <div class="headline-article">
            <a class="one-line" :href="pageDriver.path" :title="getPageTitle(pageDriver.path)" @focus="focusHeadline = true"
              @blur="focusHeadline = false" @keydown.esc="focusHeadline = false">{{ getPageTitle(pageDriver.path) }}</a>
            <span v-if="focusHeadline" class="full-title" aria-hidden="true">{{ getPageTitle(pageDriver.path) }}</span>
          </div>
        </div>
        <div v-if="otherChanges.length" class="change-chart">
          <div class="change-legend">
            <span>{{ pick('其他文章', 'Other articles') }}</span>
            <span><i class="negative" />{{ pick('下降', 'Loss') }} <i class="positive" />{{ pick('上升', 'Gain') }}</span>
          </div>
          <ol>
            <li v-for="entry in otherChanges" :key="entry.path" :class="entry.delta > 0 ? 'positive' : 'negative'">
              <a class="one-line" :href="entry.path" :title="getPageTitle(entry.path)" :aria-label="getPageTitle(entry.path)">{{ conciseTitle(entry.path) }}</a>
              <span class="diverging" aria-hidden="true"><i :style="{ width: entry.width + '%' }" /></span>
              <b :title="formatCount(entry.previous) + ' → ' + formatCount(entry.current)">{{ signedCount(entry.delta) }}</b>
            </li>
          </ol>
        </div>
        <div v-else class="single-move">
          <div v-for="value in ['current','previous']" :key="value">
            <span>{{ value === 'current' ? pick('本期', 'Current') : previousLabel }}</span>
            <i :style="{ width: 100 * pageDriver[value] / Math.max(pageDriver.previous, pageDriver.current) + '%' }" />
            <b>{{ formatCount(pageDriver[value]) }}</b>
          </div>
        </div>
      </section>
      <section v-if="countryRows.length || cityRows.length" class="chart-card region-section" :class="{ wide: !browserRows.length }"
        aria-labelledby="region-title">
        <div class="card-title">
          <h2 id="region-title"><svg class="section-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z"/></svg>{{ pick('访问地区', 'Locations') }}</h2>
          <div class="geo-controls">
            <select v-if="byCity && cityCountries.length > 1" v-model="cityCountry" class="city-filter"
              :aria-label="pick('按国家或地区筛选城市', 'Filter cities by country or region')" @change="activeRegion = 0">
              <option value="">{{ pick('全部', 'All') }}</option>
              <option v-for="code in cityCountries" :key="code" :value="code">{{ getCountryName(code) }}</option>
            </select>
            <div v-if="cityRows.length && countryRows.length" class="period-switch geo-switch" role="group"
              :aria-label="pick('地图范围', 'Map scope')">
              <button type="button" :aria-pressed="!byCity" @click="setMapMode(false)">{{ pick('全球', 'World') }}</button>
              <button type="button" :aria-pressed="byCity" @click="setMapMode(true)">{{ pick('城市', 'Cities') }}</button>
            </div>
            <span v-else>{{ byCity ? pick('城市', 'Cities') : pick('国家与地区', 'Countries and regions') }}</span>
          </div>
        </div>
        <div class="geo-layout">
          <div v-if="dots.length" class="geo-map" :class="{ zoomed: frame.scale > 1 }">
            <svg viewBox="0 0 720 296" aria-hidden="true" class="atlas" focusable="false">
              <defs>
                <pattern id="stats-land-dots" width="6.4" height="6.4" patternUnits="userSpaceOnUse">
                  <circle cx="3.2" cy="3.2" r="2.3" fill="var(--land)" />
                </pattern>
                <clipPath id="stats-land-clip"><path :d="land" :transform="'scale(' + frame.scale + ') translate(' + -frame.x + ' ' + -frame.y + ')'" fill-rule="evenodd" clip-rule="evenodd" /></clipPath>
              </defs>
              <g clip-path="url(#stats-land-clip)">
                <rect width="720" height="296" fill="url(#stats-land-dots)" />
              </g>
              <g v-for="dot in dots" :key="dot.index"
                :transform="'translate(' + dot.x + ' ' + dot.y + ')'" class="geo-dot"
                :class="{ selected: dot.index === regionIndex }"
                @pointerenter="activeRegion = dot.index" @click="activeRegion = dot.index">
                <circle r="16" fill="transparent" />
                <circle :r="dot.radius + (dot.index === regionIndex ? 9 : 4)" fill="currentColor"
                  :opacity="dot.index === regionIndex ? .21 : .10" />
                <circle :r="dot.radius" fill="currentColor" stroke="var(--panel)" stroke-width="2.5"/>
              </g>
              <circle v-if="activeDot" :cx="activeDot.x" :cy="activeDot.y" :r="activeDot.radius + 5" fill="none"
                stroke="var(--accent)" stroke-width="1.5" opacity=".75" pointer-events="none" />
              <g v-for="label in geoLabels" :key="'label-' + label.index" class="map-label"
                :class="{ selected: label.selected }" :transform="'translate(' + label.x + ' ' + label.y + ')'">
                <rect v-if="label.selected" :x="-label.w/2" :y="-label.h/2" :width="label.w" :height="label.h" rx="9" />
                <text text-anchor="middle" dominant-baseline="central">{{ label.text }}</text>
              </g>
            </svg>
            <span v-if="!activeDot" class="unplaced">{{ pick('该地点暂无可靠坐标', 'Location unavailable') }}</span>
            <span v-else-if="!geoLabels.some(label => label.selected)" class="unplaced">{{ regionRows[regionIndex].title }}</span>
          </div>
          <ol class="geo-ranking" :start="regionStart + 1" :class="{ only: !dots.length, paged: regionRows.length > 5 }">
            <li v-for="(row, i) in regionPage" :key="row.country + row.city" :class="{ selected: regionStart + i === regionIndex }">
              <button type="button" :title="row.title" :aria-pressed="regionStart + i === regionIndex"
                @pointerenter="activeRegion = regionStart + i" @focus="activeRegion = regionStart + i" @click="activeRegion = regionStart + i">
                <span>{{ row.label }}</span>
                <strong>{{ formatCount(row.count) }}<small>{{ row.share }}</small></strong>
                <span class="stem" aria-hidden="true"><i :style="{width: 100 * row.count / regionRows[0].count + '%' }" /></span>
              </button>
            </li>
          </ol>
        </div>
        <div class="geo-foot">
          <span>{{ byCity ? pick('按 IP 估算 · 至少 5 次浏览 · 全站占比', 'IP estimates · 5+ views · Site share') : pick('按 IP 估算 · 浏览量及全站占比', 'IP estimates · Views and site share') }}</span>
          <div v-if="regionRows.length > 5" class="geo-pages">
            <span>{{ pick('浏览量排名', 'View rank') }}</span>
            <button type="button" :aria-label="pick('上一页地区排名', 'Previous locations')" :disabled="regionStart === 0"
              @click="activeRegion = regionStart - 5">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>
            </button>
            <span aria-live="polite">{{ regionStart + 1 }}<template v-if="regionPage.length > 1">–{{ regionStart + regionPage.length }}</template> / {{ regionRows.length }}</span>
            <button type="button" :aria-label="pick('下一页地区排名', 'Next locations')" :disabled="regionStart + 5 >= regionRows.length"
              @click="activeRegion = regionStart + 5">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>
            </button>
          </div>
          <span v-else>{{ pick('浏览量', 'Page views') }}</span>
        </div>
      </section>

      <section v-if="browserRows.length" class="chart-card browser-section" :class="{ wide: !countryRows.length && !cityRows.length }"
        aria-labelledby="browser-title">
        <div class="card-title">
          <h2 id="browser-title"><svg class="section-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.5 8h17M12 8v13"/></svg>{{ pick('浏览器分布', 'Browsers') }}</h2>
          <span>{{ pick('占全部浏览量', 'Share of all views') }}</span>
        </div>
        <div class="browser-layout">
          <div class="browser-donut">
            <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
              <circle cx="100" cy="100" r="80" fill="none" stroke="var(--soft)" stroke-width="29"/>
              <circle v-for="(part, i) in browserRows" :key="i" class="ring-piece"
                :class="{ selected: i === browserIndex }" :style="{ '--slice': part.color }"
                cx="100" cy="100" r="80" pathLength="1" fill="none" transform="rotate(-90 100 100)"
                :stroke-dasharray="part.arc + ' ' + (1-part.arc)" :stroke-dashoffset="-part.start"
                @pointerenter="activeBrowser = i" @click="activeBrowser = i" />
            </svg>
            <div class="ring-center">
              <strong>{{ browserRows[browserIndex].percent }}</strong>
              <span>{{ browserRows[browserIndex].name }}</span>
            </div>
          </div>
          <ul class="browser-key">
            <li v-for="(part, i) in browserRows" :key="i">
              <button type="button" :aria-pressed="browserIndex === i" :style="{ '--slice': part.color }"
                @pointerenter="activeBrowser = i" @focus="activeBrowser = i" @click="activeBrowser = i">
                <i aria-hidden="true" />
                <svg class="report-icon" aria-hidden="true" focusable="false">
                  <use :href="reportIcons + '#' + part.icon" />
                </svg>
                <span :title="part.name">{{ part.name }}</span>
                <b>{{ formatCount(part.count) }}</b>
                <small>{{ part.percent }}</small>
              </button>
            </li>
          </ul>
        </div>
      </section>
      <section class="chart-card article-section" :class="{ 'show-comparison': rankHasComparison }" aria-labelledby="pages-title">
        <div class="rank-head rank-grid">
          <div class="chart-heading">
            <h2 id="pages-title"><svg class="section-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10h4v10M10 20V4h4v16M16 20V7h4v13M2 20h20"/></svg>{{ pick('文章排行', 'Articles') }}</h2>
            <div class="period-switch ranking-switch" role="group" :aria-label="pick('文章排行', 'Article rankings')">
              <button v-for="board in rankTabs" :key="board.key" type="button" :class="{ active: rankMode === board.key }"
                :aria-pressed="rankMode === board.key" @click="rankMode = board.key; pageOffset = 0">{{ board.label }}</button>
            </div>
            <button type="button" class="article-search" :aria-label="pick('查找文章','Find an article')"
              :aria-expanded="queryOpen" aria-controls="article-controls" @click="toggleSearch">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>
            </button>
          </div>
          <span class="current-count">{{ currentPeriod === 'today' ? pick('今天', 'Today') : pick('浏览量', 'Views') }}</span>
          <span v-if="rankHasComparison" class="prior-count">{{ previousLabel }}</span>
          <span v-if="rankHasComparison" class="delta-count">{{ pick('增减', 'Change') }}</span>
        </div>
        <div v-show="queryOpen || tagChoice" id="article-controls" class="article-controls">
          <button type="button" class="chosen-filter" v-if="tagChoice" @click="tagChoice = ''; pageOffset = 0"
            :aria-label="pick('清除标签 ', 'Remove tag ') + tagChoice">{{ tagChoice }} <span aria-hidden="true">×</span></button>
          <input v-if="queryOpen" v-model="articleQuery" ref="queryBox" type="search"
            :placeholder="pick('查找文章标题或路径','Find a title or path')" :aria-label="pick('文章标题或路径','Title or path')"
            @keydown.esc.stop.prevent="clearFilter" @input="pageOffset = 0" />
          <span aria-live="polite">{{ formatCount(rankedArticles.length) }} {{ pick('篇', 'results') }}</span>
          <button type="button" class="reset-search" @click="clearFilter">{{ pick('清除','Clear') }}</button>
        </div>
        <ol v-if="rankRows.length" class="movement-list ranked-list" :start="rankStart + 1">
          <li v-for="(row, index) in rankRows" :key="row.path" class="rank-grid">
            <div class="rank-title">
              <span class="rank-index" aria-hidden="true">{{ rankStart + index + 1 }}</span>
              <a class="one-line" :href="row.path" :title="getPageTitle(row.path)" @focus="focusedArticle = row.path"
                @blur="focusedArticle = null" @keydown.esc="focusedArticle = null">{{ getPageTitle(row.path) }}</a>
              <button v-if="rankHasComparison && waterfall" class="row-detail" type="button" aria-haspopup="dialog"
                :aria-label="pick('查看增减拆分 ', 'Breakdown for ') + getPageTitle(row.path)"
                :title="pick('查看这篇文章对全站增减的影响', 'Inspect this article’s contribution')" @click="openWaterfall(row.path)">
                <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16V4m0 12h16"/><path d="M5 7h5m0 3h5m-9 3h6" stroke-width="2.4"/></svg>
              </button>
              <span v-if="focusedArticle === row.path" class="full-title" aria-hidden="true">{{ getPageTitle(row.path) }}</span>
            </div>
            <span class="current-count">
              <span v-if="rankMode === 'popular'" class="volume-track" aria-hidden="true"><i :style="{ width: 100 * row.current / rankScale + '%' }" /><em v-if="rankHasComparison" :style="{left: 100 * row.previous / rankScale + '%'}" /></span>
              <strong>{{ formatCount(row.current) }}</strong>
            </span>
            <span v-if="rankHasComparison" class="prior-count">{{ formatCount(row.previous) }}</span>
            <strong v-if="rankHasComparison" class="delta-count" :class="row.current > row.previous ? 'rising' : row.current < row.previous ? 'falling' : ''">
              {{ signedCount(row.current - row.previous) }}
            </strong>
          </li>
        </ol>
        <p v-else class="movement-empty">{{ tagChoice || articleQuery ? pick('当前条件下没有匹配的文章。', 'No articles match the filters.') : rankMode === 'popular'
          ? pick('当前范围暂无文章浏览。', 'No article views in this range.')
          : comparisonSummary ? pick('没有相差至少 5 次的文章。', 'No articles changed by five views or more.')
          : pick('当前范围没有可比的上期数据。', 'No comparable previous period.') }}</p>
        <div class="rank-tools">
          <div v-if="rankedArticles.length > rankWindow" class="geo-pages rank-pages">
            <button type="button" :aria-label="pick('上一页文章', 'Previous articles')" :disabled="!rankStart"
              @click="pageOffset = rankStart - rankWindow">‹</button>
            <span aria-live="polite">{{ rankStart + 1 }}–{{ rankStart + rankRows.length }} / {{ formatCount(rankedArticles.length) }}</span>
            <button type="button" :aria-label="pick('下一页文章', 'Next articles')" :disabled="rankStart + rankWindow >= rankedArticles.length"
              @click="pageOffset = rankStart + rankWindow">›</button>
          </div>
          <p v-if="rankHasComparison && rankMode === 'popular'" class="rank-key"><i />{{ currentPeriod === 'today' ? pick('今天','Today') : pick('本期','Current') }} <em />{{ previousLabel }}</p>
        </div>
        <div v-if="tagSummary.length" class="tag-details">
          <h3>{{ pick('热门标签', 'Top tags') }}</h3>
          <ul class="tag-grid">
            <li v-for="tag in tagSummary.slice(0, 8)" :key="tag.title" class="tag-chip" :data-heat="tagHeat(tag.current)">
              <button class="tag-choice" type="button" :aria-pressed="tagChoice === tag.title"
                :title="pick('按标签筛选文章', 'Filter by tag')" @click="setTag(tag.title)">
                <span class="tag-name">{{ tag.title }}</span>
              <strong :aria-label="pick('本期 ', 'Current ') + formatCount(tag.current)">{{ formatCount(tag.current) }}</strong>
              <small v-if="comparisonSummary" :aria-label="previousLabel + ' ' + formatCount(tag.previous)">/ {{ formatCount(tag.previous) }}</small>
              </button>
            </li>
          </ul>
          <p class="tag-note">
            <span v-if="comparisonSummary">{{ currentPeriod === 'today' ? pick('今天 / 昨天同期', 'Today / Yesterday so far') : pick('本期 / 上期', 'Current / Prior') }} · </span>
            {{ pick('点标签筛选，颜色越暖浏览量越高。标签可重叠。', 'Select a tag to filter. Warmer colors mean more views. Tags can overlap.') }}
            <span v-if="tagsTruncated">{{ pick('标签和筛选仅覆盖报表已列文章。', 'Tags and filters only cover listed articles.') }}</span>
            <span v-if="featuredTag" class="tag-highlight">{{ pick('多篇带动', 'Multiple articles') }} · {{ featuredTag.title }} <strong>{{ signedCount(featuredTag.delta) }}</strong></span>
          </p>
        </div>
      </section>

      <dialog v-if="waterfall && pickedStep" class="insights-dialog" ref="movementDialog" aria-labelledby="breakdown-title"
        @close="clearWaterfall" @click.self="movementDialog.close()">
        <div class="analysis-content">
          <header class="analysis-title">
            <h2 id="breakdown-title">{{ pick('全站增减拆分', 'Site-wide change breakdown') }}</h2>
            <button class="icon-button" type="button" :aria-label="pick('关闭拆分', 'Close breakdown')" @click="movementDialog.close()" autofocus>
              <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>
            </button>
          </header>
          <div class="analysis-summary">
            <strong :class="comparisonSummary.tone">{{ signedCount(comparisonSummary.delta) }}</strong>
            <b v-if="comparisonSummary.percent" class="rate" :class="comparisonSummary.tone">{{ comparisonSummary.percent }}</b>
            <span>{{ previousLabel }} {{ formatCount(comparisonSummary.previous) }} <i>→</i> {{ currentPeriod === 'today' ? pick('今天','Today') : pick('本期','Current') }} {{ formatCount(comparisonSummary.current) }}</span>
          </div>
          <div class="steps" :style="{ '--zero': waterfall.zero + '%' }" role="group" :aria-label="pick('选择一行查看对比', 'Select a row to compare')">
            <div class="step-row waterfall-caption">
              <span>{{ pick('页面', 'Page') }}</span>
              <span>{{ pick('逐项累加', 'Cumulative contribution') }}</span>
              <span>{{ pick('增减', 'Change') }}</span>
            </div>
            <button v-for="row in waterfall.steps" :key="row.path" class="step-row" type="button"
              :class="row.delta > 0 ? 'positive' : row.delta < 0 ? 'negative' : 'neutral'"
              :title="waterfallName(row)" :aria-pressed="pickedStep.path === row.path"
              @click="pickedPath = row.path" @focus="pickedPath = row.path">
              <span>{{ row.path ? conciseTitle(row.path) : waterfallName(row) }}</span>
              <span class="step-track" aria-hidden="true" :style="waterfallStyle(row)"><i /><em /></span>
              <b>{{ signedCount(row.delta) }}</b>
            </button>
            <div class="step-row waterfall-total">
              <span>{{ pick('全站净变化', 'Net site change') }}</span>
              <span class="step-track" aria-hidden="true" :style="waterfallStyle(waterfall.net)"><i /></span>
              <b>{{ signedCount(waterfall.net.delta) }}</b>
            </div>
          </div>
          <div class="selected-article" aria-live="polite">
            <h3><a v-if="pickedStep.path" :href="pickedStep.path" :title="waterfallName(pickedStep)">{{ waterfallName(pickedStep) }} <span aria-hidden="true">↗</span></a>
              <template v-else>{{ waterfallName(pickedStep) }}</template>
            </h3>
            <div class="focus-grid">
              <span>{{ pick('浏览量','Views') }}</span>
              <b>{{ formatCount(pickedStep.previous) }} <i>→</i> {{ formatCount(pickedStep.current) }}</b>
              <strong :class="changeTone(pickedStep.delta)">{{ signedCount(pickedStep.delta) }}</strong>
              <span>{{ pick('占全站','Site share') }}</span>
              <b>{{ shareOf(pickedStep.previous, comparisonSummary.previous) }} <i>→</i> {{ shareOf(pickedStep.current, comparisonSummary.current) }}</b>
              <span class="share-inline" aria-hidden="true">
                <i :style="{ width: pickedStep.current * 100 / (comparisonSummary.current || 1) + '%' }" />
              </span>
              <span>{{ pickedStep.path ? pick('除这篇外','Without it') : pick('已列文章','Listed articles') }}</span>
              <b>{{ formatCount(remainder.previous) }} <i>→</i> {{ formatCount(remainder.current) }}</b>
              <strong class="remaining-value" :class="changeTone(remainder.delta)">{{ signedCount(remainder.delta) }}</strong>
            </div>
          </div>
          <p class="waterfall-help">{{ pick('点选文章可查看剔除该篇后的全站变化。未列页面包括其他文章和非文章页。', 'Select an article to compare the rest of the site. Other pages include unlisted articles and non-article pages.') }}</p>
        </div>
      </dialog>
      <section v-if="sourceDomains.length" class="chart-card source-section"
        :class="{ wide: sourceDomains.length > 7 }" aria-labelledby="domain-title">
        <div class="card-title">
          <h2 id="domain-title"><svg class="section-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 15 6-6M10 6l2-2a6 6 0 0 1 8 8l-2 2M14 18l-2 2a6 6 0 0 1-8-8l2-2"/></svg>{{ pick('引荐域名', 'Referring domains') }}</h2>
          <span>{{ pick('浏览量', 'Page views') }}</span>
        </div>
        <ul class="domain-list">
          <li v-for="domain in sourceDomains" :key="domain.name">
            <div class="domain-name">
              <svg v-if="domain.icon" class="report-icon" aria-hidden="true" focusable="false">
                <use :href="reportIcons + '#' + domain.icon" />
              </svg>
              <i v-else class="domain-initial" aria-hidden="true" :data-initial="domain.name[0].toUpperCase()" />
              <span>{{ domain.name }}</span>
            </div>
            <strong>{{ formatCount(domain.count) }}</strong>
            <i class="domain-track" aria-hidden="true"><i :style="{ width: 100 * domain.count / sourceDomains[0].count + '%' }" /></i>
          </li>
        </ul>
        <p class="domain-note">{{ pick('最多列出 20 个外部引荐域名，无法反映全部搜索流量。', 'Up to 20 recorded external referrers. These do not capture all search traffic.') }}</p>
      </section>
      <section class="about-stats" aria-labelledby="stats-method">
        <h2 id="stats-method">{{ pick('统计口径', 'About this data') }}</h2>
        <div>
          <p>{{ pick('同一 IP 在 10 分钟内浏览同一页面只计一次。今天从北京时间零点统计至最近已完成的整点，涨跌与昨天相同时段比较，预测不计入浏览量。', 'One view per page and IP in ten minutes. Today is compared with yesterday from Beijing midnight through the last completed hour. Forecasts are excluded.') }}</p>
          <p v-if="countryRows.length || cityRows.length">{{ pick('地图按 IP 估算，标记代表地区或城市中心。', 'IP-based estimates. Markers represent regions or city centers.') }}
            <template v-if="cityRows.length">{{ pick('城市按国家或地区和城市名汇总，仅列今天至少有 5 次浏览的前 50 座城市。坐标不明的城市仅列入排名。', 'Cities group same-name records within a country or region today. Up to 50 with at least five views. Unmatched locations are unmarked.') }}</template>
          </p>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useLang } from 'vuepress/client'
import { useRouter } from 'vue-router'
// @ts-ignore
import { pageMap, pageTags } from '@stats/page-map'
import reportIcons from '@stats/report-icons.svg'
import { browserIcon, domainIcon } from '../brand-names.mjs'
import { summarizeTags, findRisingTag } from '../tag-summary.mjs'
import { actualTrendFill, browserDistribution, regionData, mapFrame, mapDots, mapLabels } from '../report-charts.mjs'
import { land } from '../stats-atlas.mjs'
import { articleRows, rankArticles, movementBreakdown, cumulativeTimeline, cumulativeMilestones, changeTimeline, referenceDay, alignedPrior } from '../report-insights.mjs'
import { todayTrend } from '../trend-display.mjs'
import { trendJoinPlugins } from '../trend-join.mjs'
import { articlePath, referringDomains, largestPageChange, matchedChange } from '../overview-metrics.mjs'
import {
  CategoryScale,
  BarElement,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'
import { Line, Bar } from 'vue-chartjs'

ChartJS.register(
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

const reportUrl = '/stats/api'

const emptyStats = () => ({
  total: 0,
  pages: [],
  countries: [],
  uas: [],
  timeSeries: [],
  refs: [],
  previousPeriod: null,
  articleMovement: null,
})

const stats = ref(emptyStats())
const loading = ref(false)
const error = ref('')
const hasLoaded = ref(false)
const lastUpdated = ref(null)
const yesterdayHours = ref(null)
const hiddenTrendSeries = ref([])
const trendCanvas = ref(null)
const dashboard = ref(null)
const selectedBucket = ref(null)
const toggleTrendSeries = key => {
  hiddenTrendSeries.value = hiddenTrendSeries.value.includes(key)
    ? hiddenTrendSeries.value.filter(item => item !== key)
    : [...hiddenTrendSeries.value, key]
}
const currentPeriod = ref('today')
const startDate = ref('')
const endDate = ref('')
const isCustomMode = ref(false)
const customOpen = ref(false)
const appliedCustom = ref(null)
const rankMode = ref('popular')
const focusedArticle = ref(null)
const focusHeadline = ref(false)
const router = useRouter()
const lang = useLang()
const routeMap = ref(new Map())
const isEnglish = computed(() => String(lang.value || '').toLowerCase().startsWith('en'))
const pick = (zh, en) => isEnglish.value ? en : zh

let activeRequest = null
let themeObserver = null

const periods = computed(() => [
  { label: pick('今天', 'Today'), value: 'today' },
  { label: pick('7 天', '7 days'), value: '7d' },
  { label: pick('30 天', '30 days'), value: '30d' },
  { label: pick('1 年', '1 year'), value: '1y' },
])

const chartTheme = ref({
  text: '#64748b',
  muted: '#8994a5',
  actual: '#167d99',
  forecast: '#b16818',
  grid: 'rgba(148, 163, 184, 0.18)',
  surface: '#ffffff',
  tooltip: '#172033',
})

const DAY_MS = 86400000
const maxDate = computed(() => new Date(Math.max(Date.now(), lastUpdated.value?.getTime() || 0) + 8 * 3600000 - DAY_MS).toISOString().slice(0, 10))

const safeCount = value => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const sumCounts = values => values.reduce((sum, value) => sum + safeCount(value), 0)

const getCurrentLang = () => lang.value || 'zh-CN'

const formatCount = value =>
  new Intl.NumberFormat(getCurrentLang(), { maximumFractionDigits: 0 }).format(safeCount(value))

const getPageTitle = path => {
  if (!path) return pick('未知页面', 'Unknown page')
  const displayTitle = (title, fallback) => title || fallback

  if (pageMap?.[path]) return displayTitle(pageMap[path], path)

  let decoded = path
  try {
    decoded = decodeURI(path)
  }
  catch {
    decoded = path
  }

  if (pageMap?.[decoded]) return displayTitle(pageMap[decoded], decoded)

  const cleanPath = decoded.replace(/(\.html|\/)$/, '')
  if (pageMap?.[cleanPath]) return displayTitle(pageMap[cleanPath], decoded)
  if (pageMap?.[`${cleanPath}.html`]) return displayTitle(pageMap[`${cleanPath}.html`], decoded)
  if (pageMap?.[`${cleanPath}/`]) return displayTitle(pageMap[`${cleanPath}/`], decoded)
  if (routeMap.value.has(path)) return displayTitle(routeMap.value.get(path), decoded)

  return decoded || path
}

const getCountryName = code => {
  if (!code || code === 'UNKNOWN' || code === 'XX') return pick('未知地区', 'Unknown region')

  try {
    const regionNames = new Intl.DisplayNames([getCurrentLang()], { type: 'region' })
    return regionNames.of(code) || code
  }
  catch {
    return code
  }
}

const buildRouteMap = () => {
  for (const route of router.getRoutes()) {
    if (route.meta?.title) {
      routeMap.value.set(route.path, route.meta.title)
    }
  }
}

const awaitingFirstHour = computed(() => currentPeriod.value === 'today'
  && stats.value.range?.start === stats.value.range?.end && !stats.value.timeSeries.length)
const formattedTotal = computed(() => awaitingFirstHour.value ? '—' : formatCount(stats.value.total))
const hasComparison = computed(() => Boolean(comparisonSummary.value))
const signedCount = value => (value < 0 ? '−' : value > 0 ? '+' : '') + formatCount(Math.abs(value))
const beijingClock = value => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Shanghai' }).format(value)
const todayCutoff = computed(() => Number.isFinite(stats.value.range?.end) ? beijingClock(stats.value.range.end) : '—')
const comparisonSummary = computed(() => {
  const match = matchedChange(stats.value, currentPeriod.value)
  if (!match || (currentPeriod.value !== 'today' && !alignedPrior(stats.value, currentPeriod.value))) return null
  const { delta, previous, percentage } = match
  const pct = percentage !== null && Math.abs(percentage) >= 0.05
    ? new Intl.NumberFormat(getCurrentLang(), {
        style: 'percent', signDisplay: 'always', maximumFractionDigits: Math.abs(percentage) >= 100 ? 0 : 1,
      }).format(percentage / 100).replace('-', '−')
    : ''
  return {
    ...match,
    tone: delta > 0 ? 'rising' : delta < 0 ? 'falling' : '',
    label: delta === 0 ? pick('持平', 'No change')
      : (previous === 0 ? pick('新增 ', 'New ') : '') + signedCount(delta),
    percent: pct,
  }
})
const previousLabel = computed(() => currentPeriod.value === 'today'
  ? pick('昨天同期', 'Yesterday so far')
  : currentPeriod.value === '30d' ? pick('五周前同期', '5 weeks earlier') : pick('上周同期', 'Prior week'))
const comparisonBasis = computed(() => pick('较' + previousLabel.value, 'vs ' + previousLabel.value))
const pageDriver = computed(() => largestPageChange(stats.value.articleMovement, comparisonSummary.value))

const sameWeekdayOffset = computed(() => {
  const currentStart = stats.value.range?.start
  const previousStart = stats.value.previousPeriod?.range?.start
  const days = (currentStart - previousStart) / DAY_MS
  return hasComparison.value && currentPeriod.value === '30d' && days > 0 && days % 7 === 0 ? days : 0
})

const trendDescription = computed(() => {
  if (changeView.value && currentPeriod.value === 'today') return pick(
    '北京时间 00:00–' + todayCutoff.value + ' · 逐小时增减', 'Hourly change through ' + todayCutoff.value + ' Beijing',
  )
  if (changeView.value) return comparisonBasis.value + pick(' · 每日增减',' · Daily change')
  if (runningView.value) return currentPeriod.value === 'today'
    ? pick('北京时间 00:00–24:00 · 逐小时累计', 'Hourly totals · Beijing time')
    : pick('从首日开始累计', 'Running total from day one')

  if (currentPeriod.value === 'today' && stats.value.timeSeries.length === 1)
    return pick('首个两小时未结束，可看累计', 'First 2h incomplete. See Total.')
  if (currentPeriod.value === 'today') return todayChart.value.completePrior
    ? pick('北京时间 00:00–24:00 · 每 2 小时', '00:00–24:00 Beijing · 2h')
    : pick('北京时间 00:00–24:00 · 暂无昨天全天数据', 'Beijing 00–24h · Yesterday incomplete')
  if (sameWeekdayOffset.value) return pick(
    `按星期对齐，虚线为 ${sameWeekdayOffset.value / 7} 周前的同一天。`,
    `Aligned by weekday · ${sameWeekdayOffset.value / 7} weeks earlier`,
  )
  if (hasComparison.value) return pick('实线是本期，虚线是上期。', 'Solid current, dashed previous')
  return pick('按北京时间统计。', 'Times shown in Beijing time.')
})

const rankTabs = computed(() => [
  { key: 'popular', label: pick('热门', 'Popular') },
  { key: 'rising', label: pick('上升', 'Rising') },
  { key: 'falling', label: pick('下降', 'Falling') },
])
const articleData = computed(() => articleRows(stats.value))
const queryBox = ref(null)
const queryOpen = ref(false)
const articleQuery = ref('')
const tagChoice = ref('')
const pageOffset = ref(0)
const rankWindow = 8
// Tag membership is independent of prior-period coverage. Reuse the same
// canonical path matching as the tag totals and cache it while typing.
const tagsForArticles = computed(() => new Map(articleData.value.map(({ path }) =>
  [path, summarizeTags([{ path, current: 0, previous: 0 }], pageTags)
    .map(item => item.title.normalize('NFKC').toLowerCase())],
)))
const rankedArticles = computed(() => {
  const term = articleQuery.value.trim().normalize('NFKC').toLowerCase()
  const tag = tagChoice.value.normalize('NFKC').toLowerCase()
  const matches = articleData.value.filter(row => {
    if (term && !(getPageTitle(row.path) + ' ' + row.path).normalize('NFKC').toLowerCase().includes(term)) return false
    return !tag || tagsForArticles.value.get(row.path)?.includes(tag)
  })
  return rankArticles(matches, rankMode.value, hasComparison.value)
})
const rankStart = computed(() => pageOffset.value < rankedArticles.value.length ? pageOffset.value : 0)
const rankRows = computed(() => rankedArticles.value.slice(rankStart.value, rankStart.value + rankWindow))
function clearFilter() {
  tagChoice.value = ''
  queryOpen.value = false
  articleQuery.value = ''
  pageOffset.value = 0
}
async function toggleSearch() {
  if (queryOpen.value) {
    articleQuery.value = ''
    queryOpen.value = false
  } else {
    queryOpen.value = true
    await nextTick()
    queryBox.value?.focus()
  }
  pageOffset.value = 0
}
function setTag(title) {
  tagChoice.value = tagChoice.value === title ? '' : title
  articleQuery.value = ''
  queryOpen.value = false
  rankMode.value = 'popular'
  pageOffset.value = 0
}
const rankHasComparison = computed(() => hasComparison.value && rankRows.value.length > 0
  && rankRows.value.every(row => Number.isSafeInteger(row.previous) && row.previous >= 0
    && row.previous <= comparisonSummary.value.previous && row.current <= comparisonSummary.value.current))
const sourceDomains = computed(() => referringDomains(stats.value.sources, stats.value.total)
  .map(row => ({ ...row, icon: domainIcon(row.name) })))
const rankScale = computed(() => Math.max(1, ...rankedArticles.value.map(row =>
  Math.max(row.current, rankHasComparison.value ? row.previous : 0),
)))

const movementDialog = ref(null)
const pinnedArticle = ref(null)
const pickedPath = ref(null)
const waterfall = computed(() => movementBreakdown(articleData.value, comparisonSummary.value, pinnedArticle.value))
const pickedStep = computed(() => waterfall.value?.steps.find(row => row.path === pickedPath.value) || waterfall.value?.steps[0])
const remainder = computed(() => {
  const row = pickedStep.value
  const totals = comparisonSummary.value
  if (!row || !totals) return null
  const current = totals.current - row.current
  const previous = totals.previous - row.previous
  return { current, previous, delta: current - previous }
})
const shareOf = (part, total) => {
  if (!(total > 0) || !Number.isFinite(part) || part > total || part < 0) return '—'
  const ratio = part / total
  if (ratio > 0 && ratio < .0005) return '<0.1%'
  return new Intl.NumberFormat(getCurrentLang(), { style: 'percent', maximumFractionDigits: 1 }).format(ratio)
}
const changeTone = delta => delta > 0 ? 'rising' : delta < 0 ? 'falling' : ''
const waterfallStyle = step => ({ '--left': step.left + '%', '--length': step.width + '%', '--edge': step.edge + '%' })
const waterfallName = row => row.path ? getPageTitle(row.path) : pick('未列页面合计', 'All other pages')
async function openWaterfall(path) {
  pinnedArticle.value = path
  pickedPath.value = path
  await nextTick()
  if (waterfall.value) movementDialog.value?.showModal()
}
function clearWaterfall() {
  pinnedArticle.value = null
  pickedPath.value = null
}
const otherChanges = computed(() => {
  if (!pageDriver.value) return []
  const movement = stats.value.articleMovement
  const rows = [...(movement?.rising || []), ...(movement?.falling || [])]
    .filter(row => articlePath(row?.path) && row.path !== pageDriver.value.path
      && Number.isSafeInteger(row.current) && row.current >= 0 && row.current <= comparisonSummary.value.current
      && Number.isSafeInteger(row.previous) && row.previous >= 0 && row.previous <= comparisonSummary.value.previous)
    .map(row => ({ ...row, delta: row.current - row.previous }))
    .sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5)
  const max = Math.max(1, ...rows.map(row => Math.abs(row.delta)))
  return rows.map(row => ({ ...row, width: Math.abs(row.delta) * 50 / max }))
})

const activeBrowser = ref(0)
const browserRows = computed(() => {
  const pieces = browserDistribution(stats.value.uas, stats.value.total)
  const formatter = new Intl.NumberFormat(getCurrentLang(), { style: 'percent', maximumFractionDigits: 1 })
  return pieces.map((row, i) => ({
    ...row,
    icon: browserIcon(row),
    name: row.remainder ? pick('其余', 'Remaining') : row.label || pick('未知','Unknown'),
    percent: row.fraction < .0005 ? '<0.1%' : formatter.format(row.fraction),
    color: 'var(--slice-' + i + ')',
    arc: pieces.length === 1 ? 1 : row.fraction - Math.min(row.fraction * .1, .006),
  }))
})
const browserIndex = computed(() => browserRows.value[activeBrowser.value] ? activeBrowser.value : 0)
const showCities = ref(false)
const activeRegion = ref(0)
const cityCountry = ref('')
const countryRows = computed(() => regionData(stats.value))
const cityRows = computed(() => currentPeriod.value === 'today' ? regionData(stats.value, true) : [])
const cityCountries = computed(() => [...new Set(cityRows.value.map(row => row.country))])
const byCity = computed(() => Boolean(cityRows.value.length && (showCities.value || !countryRows.value.length)))
function setMapMode(city) {
  if (city === byCity.value) return
  const country = regionRows.value[regionIndex.value]?.country
  showCities.value = city
  cityCountry.value = city && cityCountries.value.includes(country) ? country : ''
  activeRegion.value = city ? 0 : Math.max(0, countryRows.value.findIndex(row => row.country === country))
}
const regionRows = computed(() => {
  const selected = cityCountries.value.includes(cityCountry.value) ? cityCountry.value : ''
  const rows = byCity.value
    ? cityRows.value.filter(row => !selected || row.country === selected)
    : countryRows.value
  return rows.map(row => {
    const country = getCountryName(row.country)
    const label = byCity.value ? (!isEnglish.value && row.point?.[2] || row.city) : country
    const share = shareOf(row.count, stats.value.total)
    return { ...row, label, share, number: formatCount(row.count), title: [label, byCity.value ? country : '', formatCount(row.count), share].filter(Boolean).join(' · ') }
  })
})
const regionIndex = computed(() => regionRows.value[activeRegion.value] ? activeRegion.value : 0)
const regionStart = computed(() => Math.floor(regionIndex.value / 5) * 5)
const regionPage = computed(() => regionRows.value.slice(regionStart.value, regionStart.value + 5))
const frame = computed(() => mapFrame(regionRows.value, byCity.value))
const dots = computed(() => mapDots(regionRows.value, frame.value))
const activeDot = computed(() => dots.value.find(dot => dot.index === regionIndex.value))
const geoLabels = computed(() => mapLabels(regionRows.value, dots.value, regionIndex.value))
const conciseTitle = path => {
  const full = getPageTitle(path)
  const first = full.split(/[：:｜|]|\s[–—-]\s/u)[0].trim()
  return first.length >= 6 ? first : full
}
const tagSummary = computed(() => summarizeTags(
  Array.isArray(stats.value.articleTagsInput?.pages) ? stats.value.articleTagsInput.pages : [], pageTags,
))
const tagsTruncated = computed(() => safeCount(stats.value.articleTagsInput?.pathCount) > (stats.value.articleTagsInput?.pages?.length || 0))
function tagHeat(views) {
  const max = tagSummary.value[0]?.current || 0
  if (max === 0 || views === 0) return 'cool'
  const ratio = views / max
  return ratio >= 0.8 ? 'hot' : ratio >= 0.6 ? 'warm' : 'cool'
}

const featuredTag = computed(() => !tagsTruncated.value && hasComparison.value ? findRisingTag(tagSummary.value) : null)

const reportRangeLabel = computed(() => appliedCustom.value
  ? appliedCustom.value.join(pick(' 至 ', ' to '))
  : periods.value.find(period => period.value === currentPeriod.value)?.label || '')
const lastUpdatedLabel = computed(() => {
  if (!lastUpdated.value) return ''

  return new Intl.DateTimeFormat(getCurrentLang(), {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Shanghai',
  }).format(lastUpdated.value)
})



const reportBuckets = rows => (rows || []).map(({ label, count }) => ({
  displayLabel: label,
  value: Number.isSafeInteger(count) && count >= 0 ? count : null,
}))

const yesterdayReference = computed(() => referenceDay(stats.value, yesterdayHours.value))
const todayChart = computed(() => todayTrend(
  stats.value.range?.start,
  stats.value.timeSeries,
  yesterdayReference.value,
))
const changes = computed(() => changeTimeline(stats.value, currentPeriod.value, comparisonSummary.value))
const running = computed(() => cumulativeTimeline(
  stats.value, currentPeriod.value, yesterdayReference.value, todayChart.value.bins, comparisonSummary.value,
))
const trendChoice = ref('time')
const trendModes = computed(() => [
  { key: 'time', name: currentPeriod.value === 'today' ? pick('分时', 'Hourly') : pick('每日', 'Daily') },
  ...(running.value.length ? [{ key: 'running', name: pick('累计', 'Total') }] : []),
  ...(changes.value ? [{ key: 'change', name: pick('增减', 'Change') }] : []),
])
const trendMode = computed(() => trendModes.value.some(m => m.key === trendChoice.value) ? trendChoice.value : 'time')
const changeView = computed(() => trendMode.value === 'change')
const runningView = computed(() => trendMode.value === 'running')
const trendPointCount = computed(() => changeView.value ? changes.value.rows.length : lineChartData.value.labels.length)
function chooseTrend(mode) {
  if (mode === trendMode.value) return
  trendChoice.value = mode
  selectedBucket.value = null
}
const selectedChange = computed(() => changeView.value ? changes.value.rows[readoutIndex.value] : null)
const graphTotal = computed(() => changeView.value ? comparisonSummary.value.delta
  : runningView.value ? stats.value.total : sumCounts(lineChartData.value.datasets[0].data))
const changeDate = row => currentPeriod.value === 'today' ? row.label : row.label.slice(5)
const runningNotes = computed(() => {
  if (!runningView.value || !hasComparison.value) return []
  const { extreme, turn } = cumulativeMilestones(running.value)
  const notes = []
  if (extreme) notes.push({ key: 'extreme', row: extreme, name: extreme.delta > 0
    ? pick('领先最多', 'Largest lead') : pick('落后最多', 'Largest deficit') })
  if (turn) notes.push({ key: 'turn', row: turn, name: turn.delta > 0
    ? pick('转为领先', 'Pulled ahead') : pick('转为落后', 'Fell behind') })
  return notes
})
const selectedGap = computed(() => {
  if (!runningView.value) return null
  const row = running.value[readoutIndex.value]
  if (row?.value == null || row.previous == null) return null
  return row.value - row.previous
})
const changeNotes = computed(() => [
  { key: 'gain', row: changes.value?.highest, name: pick('增长最多', 'Largest gain') },
  { key: 'loss', row: changes.value?.lowest, name: pick('下降最多', 'Largest drop') },
].filter(item => item.row))
const chartNotes = computed(() => changeView.value ? changeNotes.value : runningNotes.value)
const lineChartData = computed(() => {
  const isToday = currentPeriod.value === 'today'
  const currentBuckets = runningView.value ? running.value : isToday ? todayChart.value.bins : reportBuckets(stats.value.timeSeries)
  const datasets = [
    {
      seriesKey: 'actual',
      hidden: hiddenTrendSeries.value.includes('actual'),
      label: isToday ? pick('今天实测', 'Today') : hasComparison.value ? pick('本周期', 'Current period') : pick('访问次数', 'Visits'),
      data: currentBuckets.map(bucket => bucket.value),
      borderColor: chartTheme.value.actual,
      backgroundColor: actualTrendFill,
      pointBackgroundColor: chartTheme.value.actual,
      pointBorderColor: chartTheme.value.surface,
      pointBorderWidth: 2,
      pointRadius: isToday && currentBuckets.filter(b => b.value !== null).length === 1 ? 3 : 0,
      pointHoverRadius: ({ chart }) => chart.width < 490 ? 4 : 0,
      borderWidth: 3,
      fill: true,
      tension: 0.35,
      cubicInterpolationMode: 'monotone',
      spanGaps: false,
    },
  ]

  if (hasComparison.value || (isToday && todayChart.value.completePrior)) {
    const previousBuckets = reportBuckets(stats.value.previousPeriod?.timeSeries)
    datasets.push({
      seriesKey: 'previous',
      hidden: hiddenTrendSeries.value.includes('previous'),
      label: isToday ? (todayChart.value.completePrior ? pick('昨天全天', 'Yesterday') : pick('昨天同期', 'Yesterday so far')) : pick('上周期', 'Previous period'),
      data: currentBuckets.map((bucket, index) => runningView.value || isToday ? bucket.previous : previousBuckets[index]?.value ?? null),
      borderColor: chartTheme.value.muted,
      backgroundColor: 'transparent',
      pointBackgroundColor: chartTheme.value.muted,
      pointBorderColor: chartTheme.value.surface,
      pointBorderWidth: 1,
      pointRadius: 0,
      pointHoverRadius: ({ chart }) => chart.width < 490 ? 4 : 0,
      borderWidth: 2,
      borderDash: [7, 5],
      fill: false,
      tension: 0.35,
      cubicInterpolationMode: 'monotone',
      spanGaps: false,
    })
  }

  if (isToday && hasComparison.value && currentBuckets.some(bucket => bucket.forecast !== null)) {
    const firstForecast = currentBuckets.findIndex(bucket => bucket.forecast !== null)
    datasets.push({
      seriesKey: 'forecast',
      hidden: hiddenTrendSeries.value.includes('forecast'),
      label: pick('今天预测', 'Forecast'),
      data: currentBuckets.map((bucket, index) => index === firstForecast - 1 ? bucket.value : bucket.forecast),
      borderColor: chartTheme.value.forecast,
      pointBackgroundColor: chartTheme.value.forecast,
      forecastStart: firstForecast,
      pointRadius: 0,
      pointHoverRadius: ({ chart }) => chart.width < 490 ? 4 : 0,
      borderWidth: 2,
      borderDash: [2, 6],
      borderCapStyle: 'round',
      fill: false,
      tension: 0.35,
      cubicInterpolationMode: 'monotone',
      spanGaps: false,
    })
  }

  // A refreshed report may have lost a comparison or a forecast. Keep
  // at least one of the remaining lines visible.
  if (datasets.every(series => series.hidden)) datasets[0].hidden = false
  return {
    labels: currentBuckets.map(bucket => bucket.displayLabel),
    datasets,
  }
})

const readoutIndex = computed(() => {
  if (changeView.value) return Math.min(selectedBucket.value ?? changes.value.focus, changes.value.rows.length - 1)
  const datasets = lineChartData.value.datasets
  const last = Math.max(0, lineChartData.value.labels.length - 1)
  if (selectedBucket.value !== null) return Math.min(last, selectedBucket.value)
  return Math.max(datasets[0]?.data.findLastIndex(n => n !== null) ?? -1, 0)
})
const readoutLabel = i => {
  if (changeView.value) return changes.value.rows[i]?.label || ''
  if (runningView.value) return pick('截至 ', 'To ') + (lineChartData.value.labels[i] || '')
  const label = lineChartData.value.labels[i] || ''
  return currentPeriod.value === 'today' && label
    ? `${label.slice(11)}–${String((i + 1) * 2).padStart(2, '0')}:00`
    : label
}
const readoutMetrics = computed(() => lineChartData.value.datasets.map(line => {
  const i = readoutIndex.value
  const mixed = !runningView.value && line.seriesKey === 'forecast' && todayChart.value.bins[i]?.partial
  const priorDate = line.seriesKey === 'previous' && currentPeriod.value !== 'today'
    ? stats.value.previousPeriod?.timeSeries?.[i]?.label : null
  return {
    key: line.seriesKey,
    hidden: line.hidden,
    label: (mixed ? pick('预测（含 1 小时实测）', 'Estimate incl. 1 measured hour')
      : runningView.value ? line.seriesKey === 'actual' ? pick('实测累计', 'Actual')
        : line.seriesKey === 'forecast' ? pick('预测累计', 'Forecast') : currentPeriod.value === 'today' ? pick('昨天累计', 'Yesterday') : pick('上期累计', 'Prior total')
      : line.seriesKey === 'previous' && currentPeriod.value === 'today' ? pick('昨天同段', 'Yesterday') : line.label)
      + (priorDate ? ' · ' + priorDate : ''),
    value: line.forecastStart != null && i < line.forecastStart ? null : line.data[i] ?? null,
  }
}))
const setReadout = index => {
  if (!Number.isInteger(index) || index < 0 || index >= trendPointCount.value || index === selectedBucket.value) return
  selectedBucket.value = index
  trendCanvas.value?.chart?.draw()
}
const trendPlugins = [...trendJoinPlugins, {
  id: 'statsDeskReadout',
  afterEvent(chart, args) {
    // A resize or theme redraw can replay the last hover after a keyboard selection.
    if (args.replay || !args.inChartArea || !['mousemove', 'click'].includes(args.event.type)
      || !Number.isFinite(args.event.x) || !chart.scales.x) return
    const index = chart.scales.x.getValueForPixel(args.event.x)
    if (Number.isInteger(index) && index >= 0 && index < trendPointCount.value && index !== selectedBucket.value) {
      selectedBucket.value = index
      args.changed = true
    }
  },
  afterDatasetsDraw(chart) {
    if (!chart.scales.x || chart.width < 490) return
    const x = chart.scales.x.getPixelForValue(readoutIndex.value)
    const { top, bottom } = chart.chartArea
    if (![x, top, bottom].every(Number.isFinite)) return
    const ctx = chart.ctx
    ctx.save()
    ctx.strokeStyle = chartTheme.value.muted
    ctx.globalAlpha = selectedBucket.value === null ? 0.28 : 0.5
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.moveTo(x, top)
    ctx.lineTo(x, bottom)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.setLineDash([])
    ctx.lineWidth = 2
    ctx.strokeStyle = chartTheme.value.surface
    // Keep the observed point legible when the two readings nearly coincide.
    for (const { index, data } of chart.getSortedVisibleDatasetMetas().slice().reverse()) {
      const series = chart.data.datasets[index]
      const point = data[readoutIndex.value]
      if (!point || point.skip || readoutIndex.value < series.forecastStart) continue
      if (series.seriesKey !== 'previous') {
        ctx.beginPath()
        ctx.arc(point.x, point.y, 10, 0, Math.PI * 2)
        ctx.fillStyle = series.borderColor + '24'
        ctx.fill()
      }
      ctx.beginPath()
      ctx.arc(point.x, point.y, series.seriesKey === 'actual' ? 5 : 4, 0, Math.PI * 2)
      ctx.fillStyle = series.borderColor
      ctx.fill()
      ctx.stroke()
    }
    ctx.restore()
  },
}]
const barData = computed(() => {
  const rows = changes.value?.rows || []
  const theme = chartTheme.value
  return {
    labels: rows.map(row => row.label),
    datasets: [{
      label: comparisonBasis.value,
      data: rows.map(row => row.delta),
      backgroundColor: rows.map(row => row.delta < 0 ? theme.negative : theme.positive),
      hoverBackgroundColor: rows.map(row => row.delta < 0 ? theme.negative : theme.positive),
      barPercentage: .83, categoryPercentage: .84, maxBarThickness: 38,
      borderRadius: 5,
    }],
  }
})
const barOptions = computed(() => ({
  responsive: true, maintainAspectRatio: false, animation: false,
  interaction: { intersect: false, mode: 'index' },
  plugins: { legend: { display: false }, tooltip: { enabled: false } },
  scales: {
    y: {
      beginAtZero: true, grace: '9%',
      ticks: { color: chartTheme.value.text, precision: 0, maxTicksLimit: 6, padding: 7,
        callback: value => signedCount(value) },
      border: { display: false },
      grid: {
        color: ctx => ctx.tick?.value === 0 ? chartTheme.value.muted : chartTheme.value.grid,
        lineWidth: ctx => ctx.tick?.value === 0 ? 1.25 : 1, drawTicks: false,
      },
    },
    x: {
      ticks: { color: chartTheme.value.text, font: { size: 11 }, maxRotation: 0, autoSkip: false, padding: 8,
        callback(value) {
          const step = Math.max(1, Math.ceil(this.chart.data.labels.length * (currentPeriod.value === 'today' ? 27 : 46) / this.width))
          if (value % step) return null
          const label = this.getLabelForValue(value)
          return currentPeriod.value === 'today' ? label.slice(0, 2) + pick('时', 'h') : label.slice(5)
        },
      },
      border: { display: false }, grid: { display: false },
    },
  },
}))
const barPlugins = [{
  id: 'statsChangeReadout',
  afterEvent: trendPlugins.at(-1).afterEvent,
  beforeDatasetsDraw(chart) {
    const { top, bottom } = chart.chartArea
    const bar = chart.getDatasetMeta(0).data[readoutIndex.value]
    if (!bar) return
    const ctx = chart.ctx
    const width = Math.min(bar.width * 1.35, chart.chartArea.width / trendPointCount.value)
    ctx.save()
    ctx.fillStyle = (selectedChange.value?.delta < 0 ? chartTheme.value.negative : chartTheme.value.positive) + '1a'
    ctx.fillRect(bar.x - width / 2, top, width, bottom - top)
    ctx.restore()
  },
}]

const shortTrendTick = (label, longRange) => {
  if (/^\d{4}-\d{2}-\d{2} \d{2}:00$/.test(label)) {
    const hour = label.slice(11)
    return isCustomMode.value && hour === '00:00' ? `${label.slice(5, 10)} ${hour}` : hour
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(label)) {
    const day = new Date(label + 'T00:00:00Z')
    const weekday = new Intl.DateTimeFormat(getCurrentLang(), { weekday: 'short', timeZone: 'UTC' }).format(day)
    return longRange ? `${label.slice(5)} ${weekday}` : weekday
  }
  return label
}

const tooltipOptions = () => ({
  backgroundColor: chartTheme.value.tooltip,
  titleColor: '#ffffff',
  bodyColor: '#ffffff',
  borderColor: 'rgba(255, 255, 255, 0.14)',
  borderWidth: 1,
  padding: 11,
  cornerRadius: 9,
  displayColors: false,
  callbacks: {
    label: context => ` ${formatCount(context.raw)} ${pick('次浏览', 'views')}`,
  },
})

const lineOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: 'index',
  },
  animation: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      ...tooltipOptions(),
      filter: context => context.chart.width < 490,
      callbacks: {
        ...tooltipOptions().callbacks,
        label: context => {
          if (context.dataset.forecastStart != null && context.dataIndex < context.dataset.forecastStart) return ''
          const isToday = currentPeriod.value === 'today'
          if (runningView.value) return readoutLabel(context.dataIndex) + ' · ' + context.dataset.label + ' ' + formatCount(context.raw)
          const date = context.datasetIndex === 1
            ? (isToday ? todayChart.value.bins[context.dataIndex]?.previousLabel : stats.value.previousPeriod?.timeSeries?.[context.dataIndex]?.label)
            : context.label
          const range = isToday && date ? date.slice(11) + '–' + String((context.dataIndex + 1) * 2).padStart(2, '0') + ':00' : date
          const mixed = isToday && context.dataset.seriesKey === 'forecast' && todayChart.value.bins[context.dataIndex]?.partial
            ? pick('（含 1 小时实测）', ' (includes 1 measured hour)') : ''
          return `${context.dataset.label} · ${range || ''} · ${formatCount(context.raw)} ${pick('次浏览', 'views')}${mixed}`
        },
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: {
        color: chartTheme.value.text,
        precision: 0,
        maxTicksLimit: 6,
        padding: 9,
      },
      border: { display: false, dash: [3, 4] },
      grid: {
        color: chartTheme.value.grid,
        drawTicks: false,
      },
    },
    x: {
      ticks: {
        color: chartTheme.value.text,
        font: { size: 12 },
        maxRotation: 0,
        autoSkip: currentPeriod.value !== 'today',
        autoSkipPadding: 14,
        includeBounds: true,
        callback(value) {
          if (currentPeriod.value === 'today') {
            if (runningView.value) {
              const step = this.chart.width < 460 ? 6 : this.chart.width < 620 ? 4 : 3
              return value % step ? null : this.getLabelForValue(value)
            }
            const step = this.chart.width < 420 ? 3 : this.chart.width < 680 ? 2 : 1
            if (value !== 11 && (value % step !== 0 || (value === 10 && step !== 1))) return null
          }
          return currentPeriod.value === 'today'
            ? `${String(value * 2).padStart(2, '0')}–${String((value + 1) * 2).padStart(2, '0')}`
            : shortTrendTick(this.getLabelForValue(value), stats.value.timeSeries.length > 7)
        },
        padding: 10,
      },
      border: { display: false },
      grid: { display: false },
    },
  },
}))

const normalizeStats = data => ({
  ...emptyStats(),
  ...data,
  total: safeCount(data?.total),
  pages: Array.isArray(data?.pages) ? data.pages : [],
  countries: Array.isArray(data?.countries) ? data.countries : [],
  uas: Array.isArray(data?.uas) ? data.uas : [],
  timeSeries: Array.isArray(data?.timeSeries) ? data.timeSeries : [],
  previousPeriod: data?.previousPeriod
    ? {
        ...data.previousPeriod,
        timeSeries: Array.isArray(data.previousPeriod.timeSeries)
          ? data.previousPeriod.timeSeries
          : [],
      }
    : null,
})

const emit = defineEmits(['expired', 'logout'])
async function lostSession(response, controller) {
  let denied = response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)
    || response.status === 401 || response.status === 403
  if (response.status === 503) {
    const body = await response.json().catch(() => null)
    denied = ['auth_unavailable', 'not_configured'].includes(body?.code)
  }
  if (activeRequest !== controller) return true
  if (denied) {
    hasLoaded.value = false
    stats.value = emptyStats()
    yesterdayHours.value = null
    emit('expired')
  }
  return denied
}

const requestStats = async (url, period, customRange = null) => {
  activeRequest?.abort()
  const controller = new AbortController()
  activeRequest = controller
  loading.value = true
  error.value = ''

  const timeout = window.setTimeout(() => controller.abort(), 10000)

  try {
    const response = await fetch(url, {
      credentials: 'same-origin', cache: 'no-store',
      headers: { Accept: 'application/json' },
      redirect: 'manual',
      signal: controller.signal,
    })

    if (await lostSession(response, controller)) return

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      throw new Error(pick('统计服务返回了无法识别的数据格式', 'The statistics service returned an unrecognized data format'))
    }
    if (!response.ok) {
      throw new Error(pick(`统计服务返回 HTTP ${response.status}`, `The statistics service returned HTTP ${response.status}`))
    }

    const data = await response.json()
    if (activeRequest !== controller) return
    if (data.meta?.timeZone !== 'Asia/Shanghai' || !Number.isSafeInteger(data.total) || data.total < 0
      || !Array.isArray(data.timeSeries)) {
      throw new Error(pick('暂时无法读取北京时间报表。', 'The Beijing-time report is unavailable.'))
    }
    const oldDay = stats.value.range?.start
    // There is no complete two-hour point yet between 01:00 and 02:00.
    const firstHour = period === 'today' && data.timeSeries.length === 1
    if (currentPeriod.value !== period || oldDay !== data.range?.start || (appliedCustom.value || []).join() !== (customRange || []).join()) {
      yesterdayHours.value = null
      trendChoice.value = firstHour ? 'running' : 'time'
      hiddenTrendSeries.value = []
      selectedBucket.value = null
      rankMode.value = 'popular'
      clearFilter()
      clearWaterfall()
      showCities.value = false
      cityCountry.value = ''
      activeRegion.value = 0
      activeBrowser.value = 0
    } else if (firstHour && !stats.value.timeSeries.length) {
      trendChoice.value = 'running'
      selectedBucket.value = null
    }
    currentPeriod.value = period
    isCustomMode.value = Boolean(customRange)
    appliedCustom.value = customRange
    if (customRange) customOpen.value = false
    stats.value = normalizeStats(data)
    if (!cityCountries.value.includes(cityCountry.value)) cityCountry.value = ''
    hasLoaded.value = true
    const generatedAt = Number(data?.meta?.generatedAt)
    lastUpdated.value = new Date(Number.isFinite(generatedAt) ? generatedAt : Date.now())
    if (currentPeriod.value === 'today' && Number.isFinite(data.range?.start)) {
      // Reuse the existing protected report; keep the summary on matched hours.
      const day = new Date(data.range.start + 8 * 3600000 - DAY_MS).toISOString().slice(0, 10)
      const query = new URLSearchParams({ view: 'dashboard', detail: '1', from: day, through: day })
      try {
        const prior = await fetch(`${reportUrl}?${query}`, {
          credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, redirect: 'manual', signal: controller.signal,
        })
        if (await lostSession(prior, controller)) return
        if (prior.ok && prior.headers.get('content-type')?.includes('application/json')) {
          const payload = await prior.json()
          if (activeRequest === controller && payload.meta?.timeZone === 'Asia/Shanghai'
            && payload.range?.start === data.range.start - DAY_MS && payload.range?.end === data.range.start
            && Array.isArray(payload.timeSeries) && sumCounts(payload.timeSeries.map(row => row.count)) === payload.total) yesterdayHours.value = payload.timeSeries
        }
      }
      catch { /* Yesterday is optional; the primary report remains usable. */ }
    }
  }
  catch (reason) {
    if (activeRequest !== controller) return

    error.value = reason?.name === 'AbortError'
      ? pick('请求等待时间过长，请稍后重试。', 'The request timed out. Please try again.')
      : reason?.message || pick('无法连接统计服务，请稍后重试。', 'Could not connect to the statistics service. Please try again.')
  }
  finally {
    window.clearTimeout(timeout)
    if (activeRequest === controller) {
      activeRequest = null
      loading.value = false
    }
  }
}

const fetchStats = period => requestStats(
  `${reportUrl}?view=dashboard&period=${encodeURIComponent(period)}&detail=1${period === 'today' ? '&cities=1' : ''}`, period,
)

const requestCustom = range => {
  const query = new URLSearchParams({ view: 'dashboard', detail: '1', from: range[0], through: range[1] })
  return requestStats(`${reportUrl}?${query}`, '', range)
}
const fetchCustom = () => {
  if (!startDate.value || !endDate.value) return
  const duration = Date.parse(endDate.value) - Date.parse(startDate.value)
  if (!Number.isFinite(duration) || duration < 0 || duration >= 366 * DAY_MS || endDate.value > maxDate.value) {
    error.value = pick('请选择不超过 366 天的已完成日期。', 'Choose up to 366 completed calendar days.')
    return
  }
  return requestCustom([startDate.value, endDate.value])
}
const refreshCurrent = () => appliedCustom.value ? requestCustom(appliedCustom.value) : fetchStats(currentPeriod.value || 'today')

const readThemeValue = (styles, name, fallback) =>
  styles.getPropertyValue(name).trim() || fallback

const syncChartTheme = () => {
  const palette = getComputedStyle(dashboard.value)
  const isDark = document.documentElement.dataset.theme === 'dark'
    || document.documentElement.classList.contains('dark')

  chartTheme.value = {
    text: readThemeValue(palette, '--muted', '#64748b'),
    muted: readThemeValue(palette, '--line-previous', '#98aabd'),
    actual: readThemeValue(palette, '--line-today', '#287d90'),
    forecast: readThemeValue(palette, '--line-forecast', '#dc801b'),
    positive: readThemeValue(palette, '--positive', '#15ba91'),
    negative: readThemeValue(palette, '--negative', '#f77380'),
    grid: isDark ? 'rgba(148, 163, 184, 0.13)' : 'rgba(100, 116, 139, 0.14)',
    surface: readThemeValue(palette, '--panel', '#ffffff'),
    tooltip: isDark ? '#111114' : '#313139',
  }
}

onMounted(() => {
  buildRouteMap()
  syncChartTheme()
  themeObserver = new MutationObserver(syncChartTheme)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme'],
  })
  fetchStats('today')
})

onBeforeUnmount(() => {
  const controller = activeRequest
  activeRequest = null
  controller?.abort()
  themeObserver?.disconnect()
})
</script>

<style>
/* The report uses the blog layout, which reserves space for a post outline
   and reading metadata even when no outline exists. Limit this to StatsPage. */
.theme-plume:not(:has(> .vp-local-nav)) > #VPContent:has(.vp-doc-container .stats-overview) {
  margin-top: 0;
}
.vp-doc-container:has(.stats-overview) {
  padding: 18px clamp(16px, 3.4vw, 52px) 28px;
}
.vp-doc-container.is-posts:not(.has-aside):not(.has-sidebar):has(.stats-overview) > .container::after {
  content: none;
}
.vp-doc-container:not(.has-sidebar):has(.stats-overview) > .container { max-width: 1240px; }
.vp-doc-container:has(.stats-overview) > .container > .content {
  padding: 0;
  min-width: 0;
}
.vp-doc-container:has(.stats-overview) .vp-doc { padding-inline: 0; }
.vp-doc-container:has(.stats-overview) .vp-doc-meta { display: none; }
.vp-doc-container:has(.stats-overview) .page-title {
  font-size: 24px;
  font-weight: 700;
  line-height: 38px;
  letter-spacing: -.02em;
  color: var(--report-ink);
  margin: 0;
  padding: 0;
}
@media (min-width: 880px) {
  .vp-doc-container:has(.stats-overview) .vp-doc-title {
    float: inline-start;
    margin-inline-end: 24px;
  }
}
@media (max-width: 879px) {
  .vp-doc-container:has(.stats-overview) { padding: 12px 14px 24px; }
  .vp-doc-container:has(.stats-overview) .page-title { font-size: 19px; margin-bottom: 6px; }
}
</style>

<style scoped>
.stats-dashboard {
  --accent: var(--report-accent);
  --muted: var(--vp-c-text-2);
  --rule: var(--vp-c-divider);
  --panel: var(--vp-c-bg);
  --tint: var(--report-tint);
  --soft: var(--vp-c-bg-soft);
  --card-shadow: var(--vp-shadow-1);
  --gain: #087c5a;
  --loss: #bc4054;
  --line-today: #287d90;
  --line-previous: #929dab;
  --line-forecast: #dc801b;
  --tag-hot: #ba4728;
  --tag-warm: #97650e;
  --tag-cool: #32718c;
  --inset: 21px;
  --land: #bfd6dd;
  --teal: #168d89;
  --positive: #14ab82;
  --negative: #e96779;
  --slice-0: #34869b;
  --slice-1: #48bfa8;
  --slice-2: #9486d5;
  --slice-3: #f6b258;
  --slice-4: #ec7c8b;
  --slice-5: #a4b1bc;
  color: var(--report-ink);
  font: 15px/1.45 var(--vp-font-family-base);
  font-variant-numeric: tabular-nums;
}
:global(html[data-theme="dark"] .stats-overview) {
  --gain: #60d8b0;
  --loss: #ff92a2;
  --line-today: #8cccd5;
  --line-previous: #9697ad;
  --line-forecast: #f6b65b;
  --tag-hot: #ffa58e;
  --tag-warm: #f8c977;
  --tag-cool: #8fcfe9;
  --land: #415761;
  --positive: #43cea5;
  --negative: #ff8497;
  --teal: #52b9ae;
  --slice-0: #73bdcd;
  --slice-1: #41b79a;
  --slice-2: #ad98ff;
  --slice-3: #f8b459;
  --slice-4: #fb8298;
  --slice-5: #8495aa;
}
.stats-dashboard *, .stats-dashboard *::before, .stats-dashboard *::after { box-sizing: border-box; min-width: 0; }
.stats-dashboard :where(h2, h3, p, ul, ol, li) { border: 0; padding: 0; margin: 0; background: none; }
.stats-dashboard h2, .stats-dashboard h3 { font-size: 17px; font-weight: 680; line-height: 1.4; letter-spacing: -.015em; margin: 0; padding: 0; }
.stats-dashboard button, .stats-dashboard input, .stats-dashboard select { font: inherit; color: inherit; }
.stats-dashboard button, .stats-dashboard select { cursor: pointer; }
.stats-dashboard :is(button, select, input, a):focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.stats-dashboard button:disabled { opacity: .52; cursor: default; }
.stats-dashboard .one-line { transition: color .15s; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: inherit; text-decoration: none; }
.stats-dashboard .one-line:is(:hover, :focus-visible) { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.rising { color: var(--gain); }
.falling { color: var(--loss); }
.filter-card { margin-bottom: 14px; }
.filter-controls, .toolbar-meta, .period-switch, .date-picker-group, .headline-top, .chart-heading,
.trend-header, .series-key, .tag-grid {
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
}
.filter-controls, .trend-header { justify-content: space-between; }
.period-switch { border-radius: 10px; padding: 3px; gap: 2px; background: var(--panel); font-size: 14px; }
.filter-controls .period-switch { border: 1px solid var(--rule); box-shadow: var(--card-shadow); }
.period-switch button, .query-button, .secondary-button, .icon-button {
  display: inline-flex; justify-content: center; align-items: center; gap: 6px;
  min-height: 30px; border: 0; border-radius: 7px; padding: 4px 14px;
  background: transparent; color: var(--muted); transition: background .16s, color .16s;
}
.period-switch button:hover, .icon-button:hover, .series-key button:hover, .time-inspector button:hover {
  color: var(--accent); background: var(--tint);
}
.period-switch button[aria-pressed="true"], .query-button, .secondary-button {
  background: var(--tint); color: var(--accent); font-weight: 650;
}
.filter-controls .period-switch button[aria-pressed="true"] {
  background: var(--accent); color: var(--report-on-accent);
}
.toolbar-meta { margin-inline-start: auto; gap: 11px; color: var(--muted); font-size: 13px; }
.icon-button { display: grid; place-items: center; padding: 0; width: 34px; height: 34px; border-radius: 10px; color: var(--muted); border: 1px solid var(--rule); background: var(--panel); }
.date-picker-group { margin-top: 8px; padding: 12px; background: var(--tint); border-radius: 8px; align-items: end; }
.date-picker-group label { display: grid; gap: 3px; font-size: 13px; color: var(--muted); }
.date-picker-group input { padding: 5px; max-width: 100%; border: 1px solid var(--rule); border-radius: 6px; background: var(--panel); }
.stats-content {
  clear: both; display: grid; grid-template-columns: minmax(0, 2.03fr) minmax(368px, 1fr); gap: 16px;
}
.chart-card {
  background: var(--panel); border: 1px solid var(--rule); border-radius: 12px;
  padding: 17px var(--inset); box-shadow: var(--card-shadow);
}
.wide, .about-stats, .long-sources .article-section, .article-section:last-of-type { grid-column: 1 / -1; }
.stats-content:not(:has(.source-section)) .article-section { grid-column: 1 / -1; }
.card-title, .geo-controls, .traffic-heading, .delta-stat, .change-legend, .change-value, .geo-foot {
  display: flex; align-items: center; gap: 9px;
}
.card-title, .change-legend, .geo-foot { justify-content: space-between; }
.card-title { min-height: 26px; color: var(--muted); font-size: 12px; line-height: 1.4; }
.card-title h2, .rank-head h2 {
  display: inline-flex; align-items: center; gap: 8px; color: var(--report-ink);
}
.section-icon { color: var(--accent); flex-shrink: 0; }
.traffic-panel {
  padding: 18px calc(var(--inset) + 2px) 5px;
}
.traffic-heading { justify-content: flex-start; flex-wrap: wrap; column-gap: clamp(16px, 2.4vw, 36px); }
.total-panel, .period-comparison, .time-section { display: grid; gap: 4px; align-self: stretch; }
.headline-top, .headline-top h2, .comparison-note, .chart-badge {
  color: var(--muted); font-size: 13px; font-weight: 500; line-height: 1.45;
}
.headline-top h2 { color: var(--report-ink); font-size: 15px; font-weight: 630; }
.range-badge { font-size: 12px; }
.total-value { display: flex; align-items: center; line-height: 1.1; min-height: 48px; }
.total-value strong { font-size: clamp(39px, 3.28vw, 49px); font-weight: 715; letter-spacing: -.023em; }
.period-comparison { position: relative; padding-inline-start: clamp(16px, 2.4vw, 36px); }
.period-comparison::before { content: ""; position: absolute; left: 0; top: 10%; height: 80%; border-left: 1px solid var(--rule); }
.previous-value { color: var(--report-ink); font-weight: 560; }
.change-value { flex-wrap: wrap; align-self: center; gap: 6px 10px; line-height: 1.22; }
.change-value strong { font-weight: 670; font-size: 29px; letter-spacing: -.023em; }
.rate { font-size: 14px; font-weight: 640; padding: 4px 7px; border-radius: 6px; background: color-mix(in srgb, currentColor 10%, transparent); }
.time-section { justify-items: end; margin-inline-start: auto; align-items: center; max-width: 42%; }
.chart-badge { text-align: right; font-size: 12px; }
.trend-header { gap: 8px; margin-block: 9px 0; }
.trend-header h3 { font-size: 14px; color: var(--report-ink); font-weight: 630; }
.chart-heading { gap: 12px; }
.time-inspector { display: inline-flex; align-items: center; background: var(--soft); border-radius: 9px; overflow: hidden; color: var(--muted); }
.time-inspector button, .time-inspector select { height: 32px; background: transparent; border: 0; }
.time-inspector button { width: 28px; font-size: 19px; line-height: 1; }
.time-inspector button { display: grid; place-items: center; }
.time-inspector button:first-child svg { transform: rotate(180deg); }
.time-inspector select { color: var(--report-ink); font-weight: 560; display: block; font-size: 13px; max-width: 100%; text-align: center; padding: 0 3px; }
.time-inspector :is(select,button):focus-visible { outline-offset: -2px; }
.time-inspector option { background: var(--panel); color: var(--report-ink); }
.series-key { gap: 4px 12px; }
.series-key button {
  display: inline-flex; align-items: center; gap: 6px; border: 0; padding: 3px 4px; min-height: 31px;
  background: transparent; border-radius: 5px; color: var(--muted); font-size: 13px;
}
.series-key strong { font-size: 14px; font-weight: 650; min-width: 3.5ch; text-align: left; color: var(--report-ink); }
.series-key button:disabled { opacity: 1; }
.series-key button[aria-pressed="false"] { opacity: .65; text-decoration: line-through; }
.series-key button[aria-pressed="false"]::after { content: ""; width: 3.5ch; font-size: 14px; }
.series-key i { width: 18px; flex-shrink: 0; border-top: 3px solid var(--actual); }
.key-actual strong { color: var(--accent); }
.key-previous i { border-top: 2px dashed var(--prior); }
.key-forecast i { border-top: 3px dotted var(--forecast); }
.key-forecast strong { color: color-mix(in srgb, var(--line-forecast) 81%, var(--report-ink)); }
.line-chart-height { position: relative; height: clamp(183px, 22.7vh, 248px); }
.line-chart-height :deep(canvas) { max-width: 100%; }
.movement-card { display: flex; flex-direction: column; }
.positive { --fill: var(--positive); --ink: var(--gain); }
.negative { --fill: var(--negative); --ink: var(--loss); }
.article-change {
  margin-top: 11px; padding: 10px 14px 12px; border-radius: 11px;
  background: color-mix(in srgb, var(--fill) 8%, var(--panel));
}
.delta-stat { flex-wrap: wrap; gap: 4px 10px; color: var(--ink); font-size: 13px; font-weight: 580; }
.delta-stat strong { font-size: 25px; line-height: 1.2; font-weight: 690; letter-spacing: -.024em; }
.delta-stat .from-to { margin-left: auto; color: var(--muted); font-weight: 500; }
.headline-article { position: relative; margin-top: 4px; }
.headline-article a.one-line {
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  white-space: normal; font-size: 15px; font-weight: 600; line-height: 1.5; text-wrap: balance; word-break: keep-all; overflow-wrap: anywhere;
}
.change-chart { margin-top: 12px; flex: 1; display: flex; flex-direction: column; }
.change-legend { font-size: 12px; color: var(--muted); margin-bottom: 5px; }
.change-legend i { display: inline-block; width: 8px; height: 8px; border-radius: 3px; background: var(--fill); margin: 0 5px 1px 12px; }
.change-chart ol { flex: 1; display: grid; grid-auto-rows: minmax(25px, 1fr); }
.change-chart li { display: grid; grid-template-columns: minmax(0,1fr) 37% minmax(4.6ch,auto); gap: 9px; align-items: center; font-size: 13px; }
.change-chart b { color: var(--ink); font-weight: 630; text-align: right; }
.diverging { display: flex; align-items: center; height: 100%; position: relative; }
.diverging::after { content: ""; position: absolute; inset-block: 0; left: 50%; border-inline-start: 1px solid var(--rule); }
.diverging i { position: absolute; height: 10px; background: var(--fill); border-radius: 0 4px 4px 0; left: 50%; }
.negative .diverging i { border-radius: 4px 0 0 4px; right: 50%; left: auto; }
.single-move { display: grid; gap: 14px; margin: auto 0; padding-block: 14px; }
.single-move > div { display: grid; align-items: center; grid-template-columns: 25% 1fr 20%; font-size: 13px; gap: 8px; }
.single-move i { height: 14px; border-radius: 4px; background: var(--line-today); }
.single-move > div + div i { background: var(--line-previous); }
.single-move b { text-align: right; }
.article-section { padding-block: 8px 12px; }
.rank-grid {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(150px, 18%); align-items: center;
  text-align: right; gap: 10px; line-height: 1.45;
}
.show-comparison .rank-grid { grid-template-columns: minmax(0, 1fr) 24% max(11%,70px) max(9%,68px); }
.rank-head { font-size: 12px; color: var(--muted); min-height: 43px; margin-bottom: 5px; }
.rank-head h2 { color: var(--report-ink); }
.ranking-switch { font-size: 13px; background: var(--soft); border-radius: 9px; }
.ranking-switch button[aria-pressed="true"] { background: var(--panel); box-shadow: 0 1px 4px #13284915; }
.ranking-switch button { min-height: 26px; padding: 3px 13px; }
.stats-dashboard ul, .stats-dashboard ol { list-style: none; }
.ranked-list li.rank-grid { min-height: 36px; padding-block: 6px; border-top: 1px solid color-mix(in srgb, var(--rule) 65%, transparent); font-size: 14px; }
.ranked-list li:hover { background: var(--soft); }
.rank-title { position: relative; display: flex; align-items: center; gap: 8px; text-align: left; }
.rank-index {
  flex: 0 0 22px; text-align: center; color: var(--muted); font-weight: 550;
  line-height: 21px; font-size: 12px; border-radius: 6px;
}
.ranked-list li:nth-child(-n+3) .rank-index { background: var(--tint); color: var(--accent); font-weight: 660; }
.ranked-list .prior-count { color: var(--muted); font-size: 13px; }
.ranked-list .current-count { display: flex; align-items: center; justify-content: flex-end; gap: 9px; }
.ranked-list strong { font-weight: 600; }
.current-count strong { min-width: 5ch; }
.volume-track { position: relative; flex: 1; max-width: 150px; height: 6px; background: var(--soft); border-radius: 5px; }
.volume-track i { display: block; height: 100%; border-radius: inherit; background: var(--line-today); opacity: .8; }
.full-title {
  pointer-events: none; position: absolute; z-index: 2; width: max-content; max-width: 100%; top: 100%; left: 0;
  padding: 6px 8px; border: 1px solid var(--rule); border-radius: 6px; background: var(--panel); overflow-wrap: anywhere;
}
.tag-details {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px;
  padding-top: 10px; border-top: 1px solid var(--rule);
}
.tag-details h3 { font-size: 14px; line-height: 25px; }
.tag-grid { order: 2; width: 100%; display: grid; align-items: stretch; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 5px; }
.tag-chip {
  --heat: var(--tag-cool);
  display: inline-flex; align-items: baseline; gap: 4px; max-width: 100%;
  border-radius: 7px; background: color-mix(in srgb, var(--heat) 9%, var(--panel)); color: var(--heat);
  font-size: 12px; line-height: 1.48;
}
.tag-grid li.tag-chip { padding: 4px 8px; flex-wrap: wrap; gap: 1px 4px; line-height: 1.38; }
.tag-chip[data-heat="hot"] { --heat: var(--tag-hot); }
.tag-chip[data-heat="warm"] { --heat: var(--tag-warm); }
.tag-name { overflow-wrap: anywhere; width: 100%; font-weight: 590; }
.tag-chip small { color: var(--muted); font-size: 11px; white-space: nowrap; }
.tag-note { margin-left: auto; font-size: 12px; color: var(--muted); }
.tag-highlight { margin-inline-start: 8px; }
.tag-highlight strong { color: var(--gain); }
.volume-track em, .rank-key em { width: 2px; height: 12px; border-radius: 1px; background: var(--muted); }
.volume-track em { position: absolute; top: -3px; transform: translateX(-50%); }
.rank-key { display: flex; align-items: center; justify-content: flex-end; gap: 5px; color: var(--muted); font-size: 11px; padding: 5px 0 10px; }
.rank-key i { width: 19px; height: 6px; border-radius: 4px; background: var(--line-today); }
.rank-key em { margin-left: 10px; }
.tag-chip strong { font-weight: 620; }
.long-sources .tag-grid { grid-template-columns: repeat(4,minmax(0,1fr)); }
.domain-list { display: grid; gap: 14px 24px; margin-top: 16px; }
.domain-list li { display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: center; gap: 6px 12px; font-size: 13px; }
.report-icon, .domain-initial { display: block; width: 17px; height: 17px; flex: none; pointer-events: none; }
.domain-name { display: flex; align-items: center; gap: 7px; }
.domain-name span { overflow-wrap: anywhere; }
.domain-initial {
  display: grid; place-items: center; border-radius: 5px;
  background: color-mix(in srgb, var(--accent) 12%, var(--panel)); color: var(--accent);
  font: 680 11px/1 system-ui, sans-serif;
}
.domain-initial::before { content: attr(data-initial); }
.domain-list strong { font-weight: 630; white-space: nowrap; }
.domain-track { grid-column: span 2; border-radius: 4px; height: 8px; background: var(--soft); }
.domain-track i { display: block; height: 100%; background: var(--slice-0); border-radius: inherit; }
.domain-note { font-size: 12px; color: var(--muted); margin-top: 17px; }
.long-sources .domain-list { grid-template-columns: repeat(auto-fill, minmax(min(100%, 222px), 1fr)); }
.geo-controls { gap: 6px; }
.geo-switch { background: var(--soft); font-size: 13px; }
.geo-switch button { min-height: 24px; padding: 3px 14px; }
.geo-switch button[aria-pressed="true"] { background: var(--panel); box-shadow: 0 1px 4px #2d4f761a; }
.geo-controls select.city-filter { max-width: 120px; border-radius: 8px; background: var(--soft); color: var(--report-ink); padding: 5px 7px; appearance: auto; }
.geo-layout { display: grid; grid-template-columns: 65% 1fr; align-items: center; gap: 4%; margin-top: 5px; }
.geo-map { width: 100%; position: relative; isolation: isolate; }
.atlas { width: 100%; height: auto; display: block; overflow: hidden; }
.geo-dot { color: var(--line-today); cursor: pointer; }
.geo-dot.selected { color: var(--accent); }
.map-label { pointer-events: none; font-size: 18px; font-weight: 630; fill: var(--report-ink); }
.map-label text { paint-order: stroke; stroke: var(--panel); stroke-width: 5px; stroke-linejoin: round; }
.map-label.selected rect { fill: #245568; stroke: #ffffff40; stroke-width: 1.5px; }
.map-label.selected text { fill: #fff; stroke: none; font-weight: 600; }
.unplaced { position: absolute; inset: auto auto 0 0; max-width: 92%; overflow-wrap: anywhere; padding: 2px 5px; border-radius: 5px; color: var(--muted); font-size: 12px; background: var(--panel); }
.geo-ranking { display: grid; grid-auto-rows: minmax(34px,1fr); align-content: center; }
.geo-ranking.paged { min-height: 195px; align-content: start; grid-auto-rows: auto; }
.geo-ranking.only { grid-column: 1 / -1; }
.geo-ranking button { display: grid; align-items: center; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 8px;
  width: 100%; text-align: left; padding: 5px 1px 7px; border: none; background: transparent; font-size: 13px; }
.geo-ranking button span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.geo-ranking strong { font-weight: 620; }
.geo-ranking .stem { grid-column: 1 / -1; height: 4px; background: var(--soft); border-radius: 3px; }
.stem i { display: block; border-radius: inherit; height: 100%; background: var(--line-today); opacity: .68; position: relative; }
.geo-ranking .selected i { opacity: 1; }
.geo-ranking .selected button { color: var(--accent); font-weight: 640; }
.stem i::after { content: ""; position: absolute; width: 8px; height: 8px; border-radius: 100%; right: 0; top: -2px; background: inherit; }
.geo-foot { color: var(--muted); font-size: 11px; margin-top: 3px; flex-wrap: wrap; min-height: 24px; }
.geo-pages { display: flex; align-items: center; gap: 5px; }
.geo-pages button {
  display: grid; place-items: center; width: 24px; height: 24px; padding: 0;
  background: var(--soft); border-radius: 6px; border: 0;
}
.geo-pages button:enabled:hover { background: var(--tint); color: var(--accent); }
.geo-pages span[aria-live] { text-align: center; min-width: 7ch; }
.browser-section { display: flex; flex-direction: column; }
.browser-layout { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(55%, max-content); gap: 10px; align-items: center; margin: 10px auto 0; width: 100%; max-width: 480px; }
.browser-donut { position: relative; max-width: 198px; }
.browser-donut svg { width: 100%; height: auto; display: block; overflow: visible; }
.ring-piece { stroke: var(--slice); stroke-width: 29; cursor: pointer; transition: stroke-width .16s; }
.ring-piece.selected { stroke-width: 37; }
.ring-center { position: absolute; inset: 0; pointer-events: none; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.ring-center strong { font-size: clamp(18px,1.65vw,25px); letter-spacing: -.04em; font-weight: 700; line-height: 1.25; }
.ring-center span { max-width: 64%; margin-top: 3px; color: var(--muted); text-align: center; font-size: 12px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; }
.browser-key { display: grid; gap: 4px; }
.browser-key button {
  display: grid; align-items: center; grid-template-columns: 3px 17px minmax(0, 1fr) auto 43px; gap: 5px; text-align: left; width: 100%;
  border: none; background: none; padding: 7px 3px; border-radius: 6px; font-size: 12px;
}
.browser-key button[aria-pressed="true"] { background: color-mix(in srgb,var(--slice) 7%,var(--panel)); }
.browser-key i { width: 3px; height: 14px; border-radius: 2px; background: var(--slice); }
.browser-key .report-icon { color: var(--muted); }
.browser-key b { font-weight: 640; }
.browser-key span { max-width: 10ch; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.browser-key small { text-align: right; color: var(--muted); font-size: 12px; }

.mode-switch { font-size: 12px; background: var(--soft); border-radius: 9px; padding: 3px; }
.mode-switch button { min-height: 23px; padding: 3px 11px; border-radius: 6px; }
.mode-switch button[aria-pressed="true"] { background: var(--panel); box-shadow: 0 1px 4px #203a6814; }
.trend-heading { gap: 11px; }
.change-readout, .gross-change, .change-summary, .break-link, .open-breakdown, .rank-tools,
.article-controls, .analysis-title, .analysis-summary { display: flex; align-items: center; }
.change-readout { gap: 12px; min-height: 31px; color: var(--muted); font-size: 13px; }
.change-readout b { color: var(--report-ink); margin-inline-start: 4px; }
.change-readout strong { padding: 2px 7px; border-radius: 6px; background: color-mix(in srgb,currentColor 9%,transparent); font-size: 14px; }
.traffic-panel .line-chart-height.change-height { height: clamp(148px,calc(22.7vh - 36px),212px); }
.change-summary { flex-wrap: wrap; gap: 4px 10px; font-size: 12px; margin: 2px 0 6px; min-height: 28px; }
.gross-change { gap: 5px; color: var(--muted); margin-inline-end: auto; }
.gap-readout strong { font-size: 13px; font-weight: 650; }
.gross-change b { color: var(--report-ink); margin-inline-end: 7px; font-weight: 600; }
.gross-change i { width: 8px; height: 8px; border-radius: 3px; background: var(--fill); }
.change-summary button { color: var(--muted); background: var(--soft); border: 0; padding: 5px 8px; border-radius: 7px; }
.change-summary button.rising b { color: var(--gain); }
.change-summary button.falling b { color: var(--loss); }
.change-summary button:hover, .change-summary button[aria-pressed="true"] { color: var(--report-ink); background: var(--tint); }
.break-link { gap: 12px; }
.open-breakdown { gap: 4px; color: var(--accent); background: var(--tint); padding: 5px 9px; border-radius: 7px; font-weight: 580; border: 0; }
.open-breakdown:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 30%, transparent); }
.geo-ranking strong small { display: inline-block; min-width: 49px; font-weight: 450; color: var(--muted); font-size: 11px; text-align: right; }
.geo-ranking strong { white-space: nowrap; }
.stats-dashboard .article-search, .stats-dashboard .row-detail {
  display: inline-grid; place-items: center; background: transparent; border: 0; color: var(--muted);
  padding: 0; flex: 0 0 23px; height: 23px; border-radius: 5px;
}
.rank-title .one-line { flex: 1; }
.article-search[aria-expanded="true"], .article-search:hover,
.ranked-list li:is(:hover, :focus-within) .row-detail { background: var(--tint); color: var(--accent); }
.rank-tools { gap: 5px 12px; justify-content: space-between; flex-wrap: wrap; }
.rank-pages { font-size: 12px; color: var(--muted); margin: 3px 0 7px; }
.rank-pages button { font-size: 18px; line-height: 1; }
.rank-tools .rank-key { margin-left: auto; }
.article-controls { gap: 9px; font-size: 12px; color: var(--muted); padding-bottom: 9px; }
.article-controls input { flex: 1; padding: 6px 10px; border: 1px solid var(--rule); background: var(--soft); border-radius: 6px; color: var(--report-ink); }
.article-controls span, .reset-search { flex-shrink: 0; }
.chosen-filter, .reset-search { color: var(--accent); border: none; border-radius: 6px; padding: 4px 8px; background: var(--tint); }
.chosen-filter { overflow-wrap: anywhere; }
.reset-search { background: transparent; margin-inline-start: auto; }
.stats-dashboard .tag-grid li.tag-chip { padding: 0; }
.stats-dashboard .tag-choice {
  display: flex; gap: 1px 4px; flex-wrap: wrap; border-radius: 7px; background: transparent;
  width: 100%; text-align: left; align-items: baseline; padding: 4px 8px; border: 0; color: var(--heat);
}
.tag-choice:is(:hover,[aria-pressed="true"]) { box-shadow: inset 0 0 0 1.5px var(--heat); }
.tag-choice[aria-pressed="true"] { background: color-mix(in srgb, var(--heat) 10%, transparent); }
.stats-dashboard .insights-dialog {
  position: fixed; width: min(680px,94vw); max-width: none; max-height: 92dvh;
  background: var(--panel); margin: auto; padding: 0; text-align: left; border: 1px solid var(--rule);
  color: var(--report-ink); border-radius: 18px; box-shadow: 0 16px 72px #07182d36; overflow: auto;
}
.insights-dialog::backdrop { background: #0c193965; backdrop-filter: blur(3px); }
.analysis-content { padding: 21px 26px 19px; }
.analysis-title { justify-content: space-between; margin-bottom: 12px; }
.analysis-title h2 { font-size: 19px; }
.analysis-title .icon-button { width: 30px; height: 30px; padding: 0; background: var(--soft); }
.analysis-summary { gap: 9px; color: var(--muted); flex-wrap: wrap; font-size: 13px; margin-block: 0 14px; }
.analysis-summary > strong { font-size: 29px; font-weight: 695; line-height: 1.2; letter-spacing: -.04em; }
.analysis-summary > span { margin-inline-start: auto; }
.analysis-summary i, .focus-grid i { font-style: normal; color: var(--muted); padding-inline: 3px; }
.insights-dialog .step-row { display: grid; grid-template-columns: minmax(0, 1fr) 48% minmax(55px,12%); gap: 12px;
  align-items: center; border: 0; padding: 0 9px; margin: 0; width: 100%; min-height: 36px;
  font-size: 13px; text-align: left; background: none; border-radius: 7px; }
.step-row > span:first-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.step-row > :last-child { text-align: right; }
.step-row b { font-weight: 660; color: var(--ink); }
.step-row.neutral { --fill: var(--muted); --ink: var(--muted); }
.step-row[aria-pressed="true"] { background: var(--tint); }
button.step-row:hover { background: var(--soft); }
.step-row.waterfall-caption { font-size: 12px; color: var(--muted); min-height: 28px; }
.waterfall-caption span:nth-child(2) { text-align: center; }
.step-track { height: 36px; display: block; position: relative; }
.step-track::before { content: ""; position: absolute; height: 100%; left: var(--zero); border-inline-start: 1px solid var(--rule); }
.step-track i { position: absolute; top: 10px; height: 16px; left: var(--left); width: var(--length); background: var(--fill); border-radius: 4px; }
.step-track em { position: absolute; top: 26px; height: 20px; left: var(--edge); border-inline-start: 1px dashed var(--muted); opacity: .7; }
.waterfall-total { font-weight: 650; --ink: var(--accent); --fill: var(--line-today); }
.selected-article { padding: 13px 16px; margin-top: 15px; background: var(--soft); border-radius: 12px; }
.selected-article h3 { overflow-wrap: anywhere; font-size: 14px; padding-bottom: 8px; }
.selected-article h3 a { color: var(--report-ink); text-decoration: none; }
.selected-article h3 a:is(:hover,:focus), .selected-article h3 a span { color: var(--accent); }
.focus-grid { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(68px,18%); gap: 7px 15px; align-items: center; font-size: 13px; text-align: right; }
.focus-grid > span:not(.share-inline) { text-align: left; color: var(--muted); }
.focus-grid b { font-weight: 530; }
.share-inline { height: 6px; background: var(--rule); border-radius: 4px; }
.focus-grid .share-inline i { display: block; height: 100%; background: var(--line-today); border-radius: inherit; padding: 0; }
.insights-dialog .waterfall-help { font-size: 12px; color: var(--muted); margin-top: 13px; line-height: 1.5; }
@media (max-width: 1199px) {
  .trend-heading { gap: 5px; }
  .mode-switch button { padding-inline: 7px; }
  .break-link { gap: 7px; }
  .change-summary { font-size: 11px; gap: 4px; }
  .change-summary button { padding: 4px 5px; }
}
@media (min-width: 940px) and (max-width: 1095px) {
  .trend-heading h3 { display: none; }
  .rank-head .section-icon { display: none; }
}
@media (max-width: 680px) {
  .stats-dashboard .trend-heading h3 { display: block; }
  .trend-heading { width: 100%; justify-content: space-between; }
  .trend-heading .mode-switch button { min-height: 25px; padding: 3px 10px; }
  .change-readout { justify-content: space-between; gap: 4px; width: 100%; font-size: 12px; }
  .geo-ranking strong small { min-width: 45px; }
  .change-summary { justify-content: space-between; padding-bottom: 3px; }
  .gross-change { width: 100%; }
  .change-summary button { font-size: 11px; flex: 1; white-space: normal; }
  .change-summary button span { display: block; }
  .break-link > span { display: none; }
  .stats-dashboard .rank-head .chart-heading { flex-wrap: nowrap; gap: 4px; }
  .rank-head .ranking-switch { flex-wrap: nowrap; }
  .ranking-switch button { white-space: nowrap; }
  .analysis-content { padding: 15px 12px; }
  .analysis-title h2 { font-size: 16px; }
  .analysis-summary > span { width: 100%; margin-left: 0; }
  .analysis-summary > strong { font-size: 24px; }
  .insights-dialog .step-row { grid-template-columns: minmax(0,1fr) 40% minmax(46px,auto); padding: 0 5px; font-size: 12px; gap: 7px; }
  .selected-article { padding: 12px 10px; }
  .focus-grid { gap: 7px; grid-template-columns: minmax(0,1fr) auto minmax(52px,auto); font-size: 12px; }
}
@media (min-width: 1060px) and (max-height: 800px) {
  .traffic-panel .line-chart-height.change-height { height: 140px; }
}
.about-stats { display: flex; align-items: baseline; gap: 12px; padding: 0 4px; font-size: 12px; line-height: 1.7; color: var(--muted); }
.about-stats h2 { flex-shrink: 0; font-size: 13px; font-weight: 600; }
.article-section .movement-empty { padding: 12px 0; font-size: 13px; color: var(--muted); }
.inline-notice, .loading-state, .error-state { padding: 11px 14px; background: var(--tint); border-radius: 10px; margin-bottom: 10px; font-size: 14px; }
.loading-heading span { color: var(--muted); margin-left: 8px; }
.spinning { animation: spin .9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (max-width: 1199px) {
  .stats-dashboard { --inset: 16px; }
  .stats-content { gap: 12px; grid-template-columns: minmax(0,1.8fr) minmax(345px,1fr); }
  .traffic-heading { column-gap: 16px; }
  .time-section { max-width: 36%; }
  .trend-header, .traffic-panel .series-key { column-gap: 5px; }
  .chart-heading { gap: 7px; }
  .browser-layout { gap: 7px; grid-template-columns: minmax(0, 1fr) minmax(56%, max-content); }
  .browser-key button { gap: 4px; grid-template-columns: 3px 17px minmax(0,1fr) auto 42px; padding-inline: 2px; }
  .change-chart li { grid-template-columns: minmax(0,1fr) 33% minmax(4.6ch,auto); }
  .tag-grid, .long-sources .tag-grid { grid-template-columns: repeat(4,minmax(0,1fr)); }
  .tag-details { align-items: flex-start; }
  .tag-grid { width: 100%; }
  .rank-head .chart-heading { gap: 5px; }
  .ranking-switch button { padding-inline: 7px; }
}
@media (max-width: 1059px) {
  .time-section { max-width: 100%; display: flex; width: 100%; justify-content: space-between; }
  .chart-badge { text-align: left; }
  .traffic-heading { row-gap: 6px; }
  .period-comparison { padding-inline-start: 16px; }
  .rank-grid .volume-track, .rank-key { display: none; }
  .show-comparison .rank-grid { grid-template-columns: minmax(0,1fr) max(10%,58px) max(14%,64px) max(10%,64px); }
  .geo-layout { grid-template-columns: 63% 1fr; gap: 3%; }
  .time-inspector select { max-width: 170px; }
}
@media (max-width: 939px) {
  .stats-content { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .traffic-panel, .region-section, .article-section, .source-section { grid-column: 1 / -1; }
  .region-section { grid-row: auto; }
  .stats-content:has(.movement-card) .browser-section { grid-row: 2; grid-column: 2; }
  .geo-layout { grid-template-columns: 65% 1fr; gap: 4%; }
  .browser-layout { grid-template-columns: 1fr; justify-items: center; gap: 6px; }
  .browser-donut { width: 132px; }
  .browser-key { width: 100%; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; }
  .browser-key button { padding: 5px 2px; grid-template-columns: 3px 17px minmax(0,1fr) auto; }
  .browser-key small { display: none; }
  .domain-list { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .stats-content:not(:has(.browser-section)) .movement-card, .stats-content:not(:has(.movement-card)) .browser-section { grid-column: 1 / -1; }
}
@media (max-width: 680px) {
  .stats-dashboard { --inset: 13px; }
  .stats-content { grid-template-columns: minmax(0,1fr); gap: 10px; }
  .chart-card { padding-block: 13px; border-radius: 14px; }
  .traffic-panel { padding: 14px var(--inset) 4px; }
  .calendar-icon { display: none; }
  .filter-controls .period-switch { font-size: 12px; }
  .toolbar-meta { gap: 4px; font-size: 11px; }
  .filter-controls .period-switch button { padding-inline: 6px; }
  .filter-card { margin-bottom: 9px; }
  .filter-controls { gap: 4px; }
  .period-switch { font-size: 13px; }
  .period-switch button { padding-inline: 7px; }
  .traffic-heading { gap: 6px 12px; }
  .headline-top, .headline-top h2, .comparison-note { gap: 0 5px; font-size: 12px; }
  .period-comparison { padding-inline-start: 12px; }
  .range-badge, .from-to, .chart-badge { font-size: 11px; }
  .total-value, .change-value { min-height: 34px; flex-wrap: wrap; gap: 4px; }
  .total-value strong { font-size: 33px; }
  .change-value strong { font-size: 21px; }
  .rate { font-size: 12px; padding: 3px; }
  .time-section { gap: 6px; flex-wrap: wrap; }
  .time-inspector button { width: 22px; }
  .time-inspector select { font-size: 12px; }
  .trend-header { margin-top: 3px; }
  .trend-header h3 { display: none; }
  .chart-heading h2, .card-title h2 { font-size: 15px; }
  .series-key { justify-content: space-between; width: 100%; gap: 3px; }
  .series-key button { gap: 3px; padding: 0; font-size: 11px; }
  .series-key strong { font-size: 12px; min-width: 0; }
  .series-key i { width: 12px; }
  .series-key button[aria-pressed="false"]::after { display: none; }
  .line-chart-height { height: 178px; }
  .stats-content:has(.movement-card) .browser-section { grid-row: auto; grid-column: auto; }
  .browser-layout { grid-template-columns: minmax(0, 1fr) minmax(56%, max-content); gap: 8px; }
  .browser-donut { width: 100%; }
  .browser-key { grid-template-columns: 1fr; }
  .browser-key button { grid-template-columns: 3px 17px minmax(0,1fr) auto 39px; }
  .browser-key small { display: block; font-size: 11px; }
  .geo-layout { grid-template-columns: 1fr; gap: 2px; margin-top: 10px; }
  .geo-ranking { grid-auto-rows: auto; }
  .geo-ranking.paged { min-height: 145px; }
  .geo-ranking button { grid-template-columns: minmax(0,1fr) 32% auto; gap: 10px; padding-block: 5px; }
  .geo-ranking .stem { grid-column: 2; grid-row: 1; }
  .geo-ranking strong { text-align: right; }
  .geo-foot { font-size: 11px; gap: 2px; }
  .geo-pages { gap: 3px; }
  .geo-pages > span:first-child { display: none; }
  .geo-pages button { width: 29px; height: 29px; }
  .geo-controls select.city-filter { max-width: 70px; }
  .rank-grid, .show-comparison .rank-grid { grid-template-columns: minmax(0, 1fr) auto; gap: 6px; }
  .show-comparison .rank-grid { grid-template-columns: minmax(0, 1fr) auto auto; }
  .show-comparison .ranked-list li.rank-grid, .show-comparison .rank-head { grid-template-columns: minmax(0,1fr) minmax(5ch,auto) minmax(5ch,auto); }
  .rank-grid .prior-count { display: none; }
  .rank-head .chart-heading { gap: 3px; }
  .rank-head .section-icon { display: none; }
  .ranking-switch button { padding-inline: 5px; }
  .ranked-list li.rank-grid { font-size: 13px; }
  .rank-title { gap: 4px; }
  .rank-index { flex-basis: 17px; }
  .tag-grid, .long-sources .tag-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .tag-grid li.tag-chip { padding: 3px 6px; }
  .tag-note { font-size: 11px; margin-left: 0; order: 3; }
  .map-label { font-size: 20px; }
  .domain-list { grid-template-columns: 1fr; gap: 12px; }
  .about-stats { flex-direction: column; gap: 5px; }
}
@media (min-width: 1060px) and (max-height: 800px) {
  .traffic-panel { padding-block: 13px 4px; }
  .movement-card, .region-section, .browser-section { padding-block: 12px; }
  .line-chart-height { height: 176px; }
  .trend-header { margin-top: 3px; }
  .geo-ranking button { padding-block: 4px 6px; }
  .geo-ranking.paged { min-height: 185px; }
  .stats-content { row-gap: 12px; }
}
@media (max-width: 355px) {
  .browser-key button { font-size: 11px; padding-inline: 1px; gap: 3px; }
  .ring-center strong { font-size: 16px; }
  .ring-center span { font-size: 10px; }
}
@media (prefers-reduced-motion: reduce) { .spinning { animation: none; } .ring-piece { transition: none; } }
</style>
