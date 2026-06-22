'use client';

import { useMemo } from 'react';
import styles from './LoadingScreen.module.scss';

export function LoadingScreen() {
  const stars = useMemo<Array<{
    id: number;
    left: number;
    top: number;
    animationDelay: number;
    animationDuration: number;
  }>>(() =>
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      left: (i * 37) % 100,
      top: (i * 53) % 100,
      animationDelay: (i % 7) * 0.4,
      animationDuration: 2 + (i % 5) * 0.3
    })),
  []);

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.logo}>
          <span className={styles.logoText}>СТЕЛАР</span>
        </div>
        
        <div className={styles.loadingAnimation}>
          <div className={styles.orbit}>
            <div className={styles.planet}></div>
          </div>
          <div className={styles.orbit2}>
            <div className={styles.planet2}></div>
          </div>
          <div className={styles.orbit3}>
            <div className={styles.planet3}></div>
          </div>
        </div>
        
        <div className={styles.loadingText}>Загрузка...</div>
        
        <div className={styles.progressBar}>
          <div className={styles.progress}></div>
        </div>
      </div>

      {/* Анимированные звезды - только после hydration */}
      <div className={styles.stars}>
        {stars.map((star) => (
          <div
            key={star.id}
            className={styles.star}
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              animationDelay: `${star.animationDelay}s`,
              animationDuration: `${star.animationDuration}s`
            }}
          />
        ))}
      </div>
    </div>
  );
}
