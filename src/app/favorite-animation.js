const favoriteButtonAnimations = new WeakMap();

export function animateFavoriteButton(button, toFavorite) {
  if (
    !button ||
    typeof button.animate !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const motionLayer = button.querySelector('.favorite-motion-layer');
  const currentAnimation = favoriteButtonAnimations.get(button);
  currentAnimation?.cancel();

  if (motionLayer) {
    motionLayer.style.transition = 'none';
    const keyframes = toFavorite
      ? [
          { transform: 'scale(1)' },
          { transform: 'scale(1.18)', offset: 0.46 },
          { transform: 'scale(1)' }
        ]
      : [
          { transform: 'scale(1)' },
          { transform: 'scale(0.9)', offset: 0.42 },
          { transform: 'scale(1)' }
        ];
    const bounce = motionLayer.animate(keyframes, {
      duration: toFavorite ? 360 : 220,
      easing: 'cubic-bezier(.34,1.56,.64,1)'
    });
    favoriteButtonAnimations.set(button, bounce);
    const clearBounce = () => {
      motionLayer.style.transition = '';
      if (favoriteButtonAnimations.get(button) === bounce) {
        favoriteButtonAnimations.delete(button);
      }
    };
    bounce.onfinish = clearBounce;
    bounce.oncancel = clearBounce;
  }

  if (!toFavorite) return;

  const glow = button.querySelector('.favorite-glow');
  glow?.animate(
    [
      { transform: 'scale(.6)', opacity: 0 },
      { transform: 'scale(2.2)', opacity: 0.75, offset: 0.35 },
      { transform: 'scale(3.3)', opacity: 0 }
    ],
    { duration: 460, easing: 'ease-out' }
  );

  for (let index = 0; index < 6; index += 1) {
    const angle = index * 60 + (Math.random() * 14 - 7);
    const radians = (angle * Math.PI) / 180;
    const distance = 22 + Math.random() * 8;
    const offsetX = Math.cos(radians) * distance;
    const offsetY = Math.sin(radians) * distance;
    const particle = document.createElement('span');
    particle.className = 'favorite-particle';
    button.appendChild(particle);

    const particleAnimation = particle.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(0)`,
          opacity: 0
        }
      ],
      { duration: 460 + index * 16, easing: 'cubic-bezier(.2,.7,.2,1)' }
    );
    const removeParticle = () => particle.remove();
    particleAnimation.onfinish = removeParticle;
    particleAnimation.oncancel = removeParticle;
  }
}
