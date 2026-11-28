export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <a href="#top" className="brand-wordmark">
              Rochemont
            </a>
            <p className="text-sm section-subcopy" style={{ marginTop: '0.6rem', color: 'var(--text-on-dark-muted)' }}>
              Manufacture Horlogère Indépendante, Genève
            </p>
          </div>

          <nav className="footer-nav" aria-label="页脚导航">
            <a href="#studio" className="nav-link">
              交互工坊
            </a>
            <a href="#collections" className="nav-link">
              腕表系列
            </a>
            <a href="#caliber" className="nav-link">
              自产机芯
            </a>
            <a href="#craft" className="nav-link">
              制表工艺
            </a>
            <a href="#salon" className="nav-link">
              私人鉴赏
            </a>
          </nav>
        </div>

        <div className="footer-bottom text-sm">
          <span>Rue du Rhône 42, 1204 Genève, Switzerland</span>
          <span>© 2026 Rochemont Horlogerie Genève. 保留所有权利。</span>
        </div>
      </div>
    </footer>
  );
}
