import Link from "next/link";
import { workflowDefinitions } from "@/lib/workflows";

const groupOrder = ["功能列表", "扩展功能", "工作流应用"] as const;

export function HomeDashboard() {
  const groups = groupOrder.map((group) => ({
    group,
    items: workflowDefinitions.filter((item) => item.group === group)
  }));

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-rail">
        <div className="dashboard-brand">MoChat</div>
        <div className="dashboard-nav">
          <span className="dashboard-nav-item active">功能</span>
          <span className="dashboard-nav-item">对话</span>
          <span className="dashboard-nav-item">配置</span>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-hero">
          <div>
            <div className="dashboard-eyebrow">MoChat</div>
            <h1>让创意灵感，让效率跃进</h1>
            <p>把图像创作、视频推理、放大增强、数字人和服装工作流拆成独立页面，降低使用复杂度。</p>
          </div>
        </header>

        <div className="dashboard-notice">
          由人工智能模型生成的所有内容，其准确性、准确性和完整性均无法得到保证，仅供用户参考，不构成开发者的任何态度观点或表达。
        </div>

        {groups.map(({ group, items }) => (
          <section key={group} className="dashboard-section">
            <div className="dashboard-section-title">{group}</div>
            <div className={`dashboard-grid ${group === "功能列表" ? "compact" : "wide"}`}>
              {items.map((item) => (
                <Link key={item.id} href={`/studio/${item.id}`} className={`dashboard-card ${group === "功能列表" ? "icon-card" : "line-card"}`}>
                  <div className="dashboard-card-icon">{item.icon}</div>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.summary}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </section>
    </main>
  );
}
