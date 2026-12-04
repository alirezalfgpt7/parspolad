import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Language } from '../../../../../types/index.ts';
import type { HomepageSectionData } from '../../../../../utils/homepageSections.ts';
import { usePrefersReducedMotion } from '../../../../../hooks/usePrefersReducedMotion.ts';
import { Reveal } from '../../../../effects/index.ts';
import { ZeroBrokenImage } from '../../../../ui/ZeroBrokenImage.tsx';
import './section.css';

interface HomeProductsSectionProps {
  products: HomepageSectionData['products'];
  language: Language;
  eyebrow: string;
  title: string;
  backgroundUrl: string;
  backgroundColor: string;
  overlayOpacity: number;
}

export const HomeProductsSection: React.FC<HomeProductsSectionProps> = ({
  products,
  language,
  eyebrow,
  title,
  backgroundUrl,
  backgroundColor,
  overlayOpacity,
}) => {
  const shouldReduceMotion = usePrefersReducedMotion();
  const ArrowIcon = language === 'fa' ? ArrowLeft : ArrowRight;
  if (!products.length) return null;

  return (
    <section
      id="home-products"
      className="home-product-chain home-page-snap-section"
      style={{
        '--home-products-background': backgroundColor,
        '--home-products-overlay': overlayOpacity,
      } as React.CSSProperties}
    >
      {backgroundUrl && (
        <ZeroBrokenImage
          src={backgroundUrl}
          alt=""
          aria-hidden="true"
          className="home-product-chain-background"
        />
      )}
      {backgroundUrl && <div className="home-product-chain-overlay" aria-hidden="true" />}
      <div className="home-product-chain-grid" aria-hidden="true" />
      <div className="home-product-chain-content mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <header className="home-product-chain-heading">
            <div>
              <p className="home-product-chain-eyebrow">{eyebrow}</p>
              {(() => {
                const accentIndex = title.indexOf('،');
                if (accentIndex >= 0) {
                  return (
                    <h2 className="home-product-chain-title" style={{ textWrap: 'balance' }}>
                      {title.slice(0, accentIndex + 1)}
                      <span>{title.slice(accentIndex + 1)}</span>
                    </h2>
                  );
                }
                return <h2 className="home-product-chain-title" style={{ textWrap: 'balance' }}>{title}</h2>;
              })()}
            </div>
            <Link to="/products" className="home-product-chain-all-link">
              <span>{language === 'fa' ? 'مشاهده همه محصولات' : 'View all products'}</span>
              <ArrowIcon className="h-4 w-4" aria-hidden="true" />
            </Link>
          </header>
        </Reveal>
        <div className="home-product-chain-grid-cards">
          {products.map((product, index) => (
            <Reveal key={product.id} delay={shouldReduceMotion ? 0 : index * 0.08}>
              <article className="home-product-chain-card">
                <div className="home-product-chain-card-top">
                  <span>{product.model_code || String(product.id).padStart(2, '0')}</span>
                  <span>{language === 'fa' ? product.category_fa : product.category_en}</span>
                </div>
                <div className="home-product-chain-image">
                  <ZeroBrokenImage
                    src={product.image_url}
                    alt={language === 'fa' ? product.name_fa : product.name_en}
                    className="h-full w-full object-contain"
                  />
                </div>
                <h3>
                  <Link to={`/products/${product.slug}`} className="hover:text-(--theme-primary-ink)">
                    {language === 'fa' ? product.name_fa : product.name_en}
                  </Link>
                </h3>
                <p>{language === 'fa' ? product.summary_fa : product.summary_en}</p>
                <Link to={`/products/${product.slug}`} className="home-product-chain-link">
                  <span>{language === 'fa' ? 'مشاهده جزئیات محصول' : 'View product details'}</span>
                  <ArrowIcon className="h-4 w-4" />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
