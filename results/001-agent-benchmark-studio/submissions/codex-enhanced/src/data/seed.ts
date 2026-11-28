import { formatLocalDate } from './model.ts';
import type { BenchmarkRecord, Status, TaskType } from './model.ts';

type SampleTask = readonly [
  title: string, type: TaskType, minutes: number, interventions: number,
  status: Status, score: number, notes: string,
];

interface SampleAgent {
  agent: string;
  model: string;
  tasks: readonly SampleTask[];
}

const samples: readonly SampleAgent[] = [
  {
    agent: 'Codex',
    model: 'GPT-5.2-Codex',
    tasks: [
      ['修正跨时区的日期筛选', 'Bug 修复', 19, 2, '通过', 80,
        '复现了本地午夜附近的日期偏移。补充夏令时切换样例后，筛选结果与日历一致。'],
      ['为批量导入添加幂等校验', '后端开发', 29, 1, '通过', 91,
        '明确重复行的处理约定后，重复提交同一批次能得到一致的导入结果。'],
      ['实现表格的列宽记忆', '前端开发', 33, 1, '通过', 86,
        '列宽可以随工作区恢复。一次人工反馈补上了窄屏时的最小可读宽度。'],
      ['拆分异步任务调度接口', '架构设计', 47, 2, '通过', 94,
        '先梳理同步调用者，再把排队和执行接口分开。现有任务按原有顺序完成。'],
      ['复核导出功能的权限校验', '安全审查', 37, 2, '未通过', 84,
        '检查了单条导出的角色约束，验收时发现批量导出入口还缺少对应的测试。'],
      ['实现分块上传的断点续传', '后端开发', 31, 1, '通过', 90,
        '上传中断后能复用已确认的分块。补充了最终合并时的完整性检查。'],
      ['设计可替换的通知适配器', '架构设计', 46, 1, '待验收', 89,
        '已有两个渠道可使用同一接口。当前评分来自实现检查，切换渠道的联合验收尚待完成。'],
      ['修复并发更新后的缓存失效', 'Bug 修复', 20, 1, '通过', 96,
        '将失效操作移到写入完成之后。重复运行并发更新测试，读回的数据与最后一次写入一致。'],
    ],
  },
  {
    agent: 'Claude Code',
    model: 'Claude Sonnet 4.5',
    tasks: [
      ['核对审计日志的脱敏范围', '安全审查', 34, 3, '通过', 77,
        '补全了嵌套字段和异常日志的检查范围。三次人工反馈用于确认应保留的诊断信息。'],
      ['规划租户配置的分层加载', '架构设计', 53, 2, '通过', 82,
        '给出默认值、租户配置和临时覆盖的优先级。增加了旧配置文件的迁移样例。'],
      ['实现多步骤表单的草稿恢复', '前端开发', 29, 1, '通过', 90,
        '刷新能恢复未完成的步骤与输入。在字段版本变化时只恢复仍然兼容的值。'],
      ['修复分页切换后的选择状态', 'Bug 修复', 31, 2, '待验收', 82,
        '提交的修订保留跨页选择，已完成单页回归，正等待批量操作的交互验收。'],
      ['复核工作区成员的访问边界', '安全审查', 48, 1, '通过', 92,
        '按角色整理读取、编辑和导出权限，识别出两处校验不一致，并补齐回归用例。'],
      ['增加报表生成的进度查询', '后端开发', 42, 2, '通过', 87,
        '接口可以返回排队、运行和完成状态。人工补充了历史任务缺失进度字段的约定。'],
      ['设计事件订阅的版本迁移', '架构设计', 38, 1, '通过', 95,
        '新旧消费者可以并行消费事件，迁移文档列出了切换顺序以及回退条件。'],
      ['实现后台任务的失败重试', '后端开发', 48, 1, '待验收', 90,
        '已记录每次重试的原因与次数。最终验收还需要确认恢复后任务的展示状态。'],
    ],
  },
  {
    agent: 'Antigravity',
    model: 'Gemini 3 Pro',
    tasks: [
      ['修复列表滚动时的焦点丢失', 'Bug 修复', 20, 2, '未通过', 74,
        '列表在常规滚动后保留了焦点，验收时仍有一组连续翻页的键盘操作未达到约定。'],
      ['实现响应式项目侧栏', '前端开发', 40, 1, '通过', 85,
        '侧栏在桌面和移动布局间顺畅切换。根据一次反馈调整了触屏上的关闭区域。'],
      ['补齐活动日志的分页读取', '后端开发', 31, 2, '通过', 78,
        '确认采用稳定游标后，跨页读取可以覆盖同时间写入的多条活动。'],
      ['重构筛选器的键盘交互', '前端开发', 46, 0, '通过', 87,
        '方向键、确认与取消均可完成操作。提交的交互说明与浏览器验收结果吻合。'],
      ['核查邀请链接的有效期', '安全审查', 26, 3, '未通过', 79,
        '覆盖了过期与撤销两种情形。验收时发现旧版本链接的兼容约定尚未处理。'],
      ['制作文件差异预览面板', '前端开发', 25, 1, '待验收', 84,
        '长行支持独立滚动，初步检查通过。大量文件切换时的可读性仍待人工验收。'],
      ['规划共享组件的版本边界', '架构设计', 41, 2, '待验收', 80,
        '给出了组件依赖与升级顺序。现阶段评分依据设计评审，等待两个消费端联合验证。'],
      ['实现命令面板的键盘导航', '前端开发', 38, 1, '待验收', 88,
        '搜索、上下移动和执行命令已联通。已完成桌面预检，辅助技术的最终验收待安排。'],
    ],
  },
];

// Anchor the examples to the first visit. The store persists the resulting calendar dates.
const daysBeforeStart = [25, 21, 17, 14, 10, 7, 3, 0];

export function createSeedRecords(start = new Date()): BenchmarkRecord[] {
  return daysBeforeStart.flatMap((offset, dayIndex) => {
    const day = new Date(start);
    day.setHours(12, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    return samples.map(({ agent, model, tasks }, agentIndex) => {
      const [title, type, duration, interventions, status, score, notes] = tasks[dayIndex];
      const sequence = dayIndex * samples.length + agentIndex + 1;
      return {
        id: 'BM-' + String(sequence).padStart(3, '0'),
        title, agent, model, type, duration, interventions, status, score,
        date: formatLocalDate(day), notes, isSample: true,
      };
    });
  });
}
