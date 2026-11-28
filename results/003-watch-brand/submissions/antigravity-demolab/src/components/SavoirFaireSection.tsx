import { CRAFT_CHAPTERS } from '../data/timepieces';
import { CraftPlate } from './CraftPlates';

export function SavoirFaireSection() {
  return (
    <section id="craft" className="craft-section">
      <div className="container">
        <div className="section-header-row">
          <h2>经得起放大镜审视的手工技艺</h2>
          <p className="body-copy section-subcopy">
            从夹板背面最隐蔽的内角到表盘正面的釉面光泽，每道润饰工序均由日内瓦工坊独立制表师手工完成。
          </p>
        </div>

        <div className="craft-rows">
          {CRAFT_CHAPTERS.map((chapter, index) => (
            <article
              key={chapter.id}
              className={`craft-row ${index % 2 === 1 ? 'is-reversed' : ''}`}
            >
              <CraftPlate kind={chapter.id} />
              <div className="craft-copy">
                <h3>{chapter.title}</h3>
                <p className="body-copy">{chapter.subtitle}</p>
                <p className="body-copy section-subcopy">{chapter.description}</p>
                <p className="text-sm section-subcopy">{chapter.detailNote}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
