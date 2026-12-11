
<script setup>
const tenantSteps = [
  {
    number: '01',
    title: 'Find a place that fits',
    text: 'Search available homes by area, rent, bedrooms, and the features that matter to you.',
  },
  {
    number: '02',
    title: 'Review the details',
    text: 'Compare photos, amenities, availability, and listing information before you reach out.',
  },
  {
    number: '03',
    title: 'Talk with the landlord',
    text: 'Send a message to ask questions and arrange a viewing. Your conversation stays in your account.',
  },
  {
    number: '04',
    title: 'Arrange your move',
    text: 'Meet, confirm the terms directly, and complete your rental agreement before moving in.',
  },
]

const landlordSteps = [
  'Create a listing with clear photos, accurate rent, and complete property details.',
  'Submit it for review and keep its availability up to date.',
  'Reply to tenant questions and arrange viewings through messages.',
]
</script>

<template>
  <div class="how-page">
    <!-- Hero -->
    <section class="hero">
      <div class="container hero-inner">
        <div class="hero-content">
          <span class="eyebrow">
            <span class="eyebrow-dot" aria-hidden="true"></span>
            A simpler way to rent
          </span>

          <h1>
            Find a place to call
            <span>home.</span>
          </h1>

          <p class="hero-description">
            From your first search to your first day at home,
            keep the important steps clear and in one place.
          </p>

          <div class="hero-actions">
            <RouterLink
              class="btn btn-primary hero-button"
              to="/properties"
            >
              Browse homes

              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M5 12h14M13 6l6 6-6 6"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </RouterLink>

            <RouterLink
              class="text-link"
              to="/register"
            >
              Create an account
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
        </div>

        <div class="hero-decoration" aria-hidden="true">
          <div class="decoration-card decoration-card-main">
            <div class="decoration-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5Z"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linejoin="round"
                />
                <path
                  d="M8 22v-7h8v7"
                  stroke="currentColor"
                  stroke-width="1.6"
                />
              </svg>
            </div>

            <div>
              <span>Find your next</span>
              <strong>home</strong>
            </div>
          </div>

          <div class="decoration-card decoration-card-small">
            <span class="check-icon">✓</span>
            <span>Simple &amp; clear</span>
          </div>
        </div>
      </div>
    </section>

    <main class="container content">
      <!-- Tenant Steps -->
      <section
        class="tenant-section"
        aria-labelledby="tenant-heading"
      >
        <div class="section-intro">
          <span class="eyebrow">For tenants</span>

          <h2 id="tenant-heading">
            Your next home,
            <span>step by step.</span>
          </h2>

          <p>
            Take your time to compare listings and speak with
            the landlord before making a decision.
          </p>
        </div>

        <ol class="steps">
          <li
            v-for="(step, index) in tenantSteps"
            :key="step.number"
            class="step-card"
            :style="{ '--step-index': index }"
          >
            <div class="step-top">
              <span class="step-number">
                {{ step.number }}
              </span>

              <span
                v-if="index < tenantSteps.length - 1"
                class="step-connector"
                aria-hidden="true"
              ></span>
            </div>

            <div class="step-content">
              <h3>{{ step.title }}</h3>
              <p>{{ step.text }}</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- Landlord Section -->
      <section
        class="landlord-section"
        aria-labelledby="landlord-heading"
      >
        <div class="landlord-copy">
          <span class="eyebrow">For landlords</span>

          <h2 id="landlord-heading">
            Reach people looking
            <span>for a home.</span>
          </h2>

          <p>
            Share an accurate listing, respond to interested tenants,
            and manage your properties from your landlord dashboard.
          </p>

          <RouterLink
            class="btn btn-secondary landlord-button"
            to="/register?role=landlord"
          >
            List your property

            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 12h14M13 6l6 6-6 6"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </RouterLink>
        </div>

        <ol class="landlord-steps">
          <li
            v-for="(step, index) in landlordSteps"
            :key="step"
          >
            <span class="landlord-number">
              {{ String(index + 1).padStart(2, '0') }}
            </span>

            <div class="landlord-step-content">
              <span class="landlord-step-title">
                Step {{ index + 1 }}
              </span>

              <p>{{ step }}</p>
            </div>
          </li>
        </ol>
      </section>

      <!-- Closing CTA -->
      <section class="closing">
        <div class="closing-copy">
          <span class="closing-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10.5Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
              <path
                d="M8 22v-7h8v7"
                stroke="currentColor"
                stroke-width="1.7"
              />
            </svg>
          </span>

          <div>
            <h2>Ready to get started?</h2>
            <p>
              Explore current listings and find a place
              that feels right.
            </p>
          </div>
        </div>

        <RouterLink
          class="btn btn-primary"
          to="/properties"
        >
          Search properties

          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 12h14M13 6l6 6-6 6"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </RouterLink>
      </section>
    </main>
  </div>
</template>

<style scoped>
/* ========================================
   Page
======================================== */

.how-page {
  min-height: 100%;
  color: #0f172a;
  background: #ffffff;
  overflow: hidden;
}

/* ========================================
   Hero
======================================== */

.hero {
  position: relative;

  padding: clamp(64px, 8vw, 108px) 0;

  background:
    radial-gradient(
      circle at 85% 20%,
      rgba(37, 99, 235, 0.08),
      transparent 32%
    ),
    linear-gradient(
      135deg,
      #f7fbff 0%,
      #f8fafc 58%,
      #ffffff 100%
    );

  border-bottom: 1px solid #e2e8f0;
}

.hero-inner {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 60px;

  max-width: 1180px;
}

.hero-content {
  max-width: 720px;

  animation: hero-enter 0.55s ease both;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  color: #2563eb;

  font-size: 0.76rem;
  font-weight: 750;
  letter-spacing: 0.09em;
  line-height: 1.2;

  text-transform: uppercase;
}

.eyebrow-dot {
  width: 7px;
  height: 7px;

  border-radius: 50%;

  background: #2563eb;
}

h1 {
  max-width: 760px;

  margin: 15px 0 0;

  color: #0f172a;

  font-size: clamp(2.4rem, 5vw, 4.2rem);
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1.04;
}

h1 span {
  color: #2563eb;
}

.hero-description {
  max-width: 650px;

  margin: 22px 0 0;

  color: #64748b;

  font-size: clamp(1rem, 1.5vw, 1.12rem);
  line-height: 1.75;
}

.hero-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;

  margin-top: 32px;
}

.hero-button,
.landlord-button,
.closing .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
}

.hero-button svg,
.landlord-button svg,
.closing .btn svg {
  width: 17px;
  height: 17px;

  transition: transform 0.18s ease;
}

.hero-button:hover svg,
.landlord-button:hover svg,
.closing .btn:hover svg {
  transform: translateX(3px);
}

.text-link {
  display: inline-flex;
  align-items: center;
  gap: 7px;

  color: #334155;

  font-size: 0.94rem;
  font-weight: 650;

  text-decoration: none;

  transition:
    color 0.18s ease,
    gap 0.18s ease;
}

.text-link:hover {
  color: #2563eb;
  gap: 10px;
}

.text-link:focus-visible {
  outline: 3px solid rgba(37, 99, 235, 0.18);
  outline-offset: 4px;
  border-radius: 4px;
}

/* ========================================
   Hero Decoration
======================================== */

.hero-decoration {
  position: relative;

  flex: 0 0 300px;

  width: 300px;
  height: 240px;

  animation: decoration-enter 0.65s 0.1s ease both;
}

.decoration-card {
  position: absolute;

  display: flex;
  align-items: center;
  gap: 13px;

  border: 1px solid #dbe5ef;
  border-radius: 15px;

  background: rgba(255, 255, 255, 0.92);

  box-shadow: 0 18px 45px rgba(15, 23, 42, 0.09);

  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.decoration-card-main {
  top: 40px;
  right: 10px;

  width: 230px;

  padding: 19px;
}

.decoration-card-main span {
  display: block;

  color: #64748b;

  font-size: 0.72rem;
}

.decoration-card-main strong {
  display: block;

  margin-top: 2px;

  color: #0f172a;

  font-size: 1rem;
}

.decoration-icon {
  display: grid;
  place-items: center;

  width: 46px;
  height: 46px;

  flex: 0 0 46px;

  border-radius: 12px;

  background: #eff6ff;
  color: #2563eb;
}

.decoration-icon svg {
  width: 24px;
  height: 24px;
}

.decoration-card-small {
  left: 5px;
  bottom: 35px;

  padding: 12px 15px;

  color: #334155;

  font-size: 0.8rem;
  font-weight: 650;
}

.check-icon {
  display: grid;
  place-items: center;

  width: 27px;
  height: 27px;

  border-radius: 50%;

  background: #dcfce7;
  color: #16a34a;

  font-size: 0.8rem;
  font-weight: 800;
}

/* ========================================
   Main Content
======================================== */

.content {
  padding-top: clamp(56px, 7vw, 86px);
  padding-bottom: 80px;
}

/* ========================================
   Section Intro
======================================== */

.section-intro {
  max-width: 700px;
}

.section-intro h2,
.landlord-copy h2 {
  margin: 10px 0 0;

  color: #0f172a;

  font-size: clamp(1.8rem, 3vw, 2.45rem);
  font-weight: 780;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.section-intro h2 span,
.landlord-copy h2 span {
  color: #2563eb;
}

.section-intro > p,
.landlord-copy > p {
  max-width: 650px;

  margin: 13px 0 0;

  color: #64748b;

  font-size: 1rem;
  line-height: 1.75;
}

/* ========================================
   Tenant Steps
======================================== */

.steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;

  margin: 34px 0 0;
  padding: 0;

  list-style: none;
}

.step-card {
  position: relative;

  display: flex;
  flex-direction: column;
  gap: 28px;

  min-height: 230px;

  padding: 23px;

  border: 1px solid #e2e8f0;
  border-radius: 14px;

  background: #ffffff;

  box-shadow: 0 3px 12px rgba(15, 23, 42, 0.035);

  animation: card-enter 0.45s calc(var(--step-index) * 70ms) ease both;

  transition:
    transform 0.2s ease,
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.step-card:hover {
  transform: translateY(-5px);

  border-color: #bfdbfe;

  box-shadow: 0 16px 32px rgba(15, 23, 42, 0.08);
}

.step-top {
  position: relative;
}

.step-number {
  display: grid;
  place-items: center;

  width: 44px;
  height: 44px;

  border: 1px solid #bfdbfe;
  border-radius: 11px;

  background: #eff6ff;
  color: #2563eb;

  font-size: 0.8rem;
  font-weight: 800;
}

.step-connector {
  position: absolute;

  top: 22px;
  left: 55px;

  width: calc(100% + 16px);
  height: 1px;

  background: #e2e8f0;
}

.step-card:last-child .step-connector {
  display: none;
}

.step-content {
  margin-top: auto;
}

.step-card h3 {
  margin: 0;

  color: #1e293b;

  font-size: 1.08rem;
  font-weight: 720;
  line-height: 1.35;
}

.step-card p {
  margin: 9px 0 0;

  color: #64748b;

  font-size: 0.92rem;
  line-height: 1.7;
}

/* ========================================
   Landlord Section
======================================== */

.landlord-section {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: clamp(36px, 6vw, 72px);

  margin-top: 78px;
  padding: clamp(28px, 5vw, 48px);

  border: 1px solid #dbe5ef;
  border-radius: 18px;

  background:
    linear-gradient(
      135deg,
      #f8fbff 0%,
      #ffffff 70%
    );

  box-shadow: 0 10px 35px rgba(15, 23, 42, 0.045);
}

.landlord-copy {
  align-self: center;
}

.landlord-button {
  margin-top: 24px;
}

.landlord-steps {
  display: grid;
  gap: 14px;

  margin: 0;
  padding: 0;

  list-style: none;
}

.landlord-steps li {
  display: flex;
  align-items: flex-start;
  gap: 15px;

  padding: 17px;

  border: 1px solid #e2e8f0;
  border-radius: 12px;

  background: #ffffff;

  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    box-shadow 0.18s ease;
}

.landlord-steps li:hover {
  transform: translateX(3px);

  border-color: #bfdbfe;

  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.055);
}

.landlord-number {
  display: grid;
  place-items: center;

  width: 35px;
  height: 35px;

  flex: 0 0 35px;

  border-radius: 9px;

  background: #eff6ff;
  color: #2563eb;

  font-size: 0.75rem;
  font-weight: 800;
}

.landlord-step-content {
  min-width: 0;
}

.landlord-step-title {
  display: block;

  color: #94a3b8;

  font-size: 0.7rem;
  font-weight: 750;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.landlord-steps p {
  margin: 4px 0 0;

  color: #475569;

  font-size: 0.92rem;
  line-height: 1.65;
}

/* ========================================
   Closing CTA
======================================== */

.closing {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 28px;

  margin-top: 64px;
  padding-top: 30px;

  border-top: 1px solid #e2e8f0;
}

.closing-copy {
  display: flex;
  align-items: center;
  gap: 14px;
}

.closing-icon {
  display: grid;
  place-items: center;

  width: 44px;
  height: 44px;

  flex: 0 0 44px;

  border-radius: 11px;

  background: #eff6ff;
  color: #2563eb;
}

.closing-icon svg {
  width: 22px;
  height: 22px;
}

.closing h2 {
  margin: 0;

  color: #0f172a;

  font-size: 1.35rem;
  font-weight: 750;
}

.closing p {
  margin: 5px 0 0;

  color: #64748b;

  font-size: 0.92rem;
}

/* ========================================
   Animations
======================================== */

@keyframes hero-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes decoration-enter {
  from {
    opacity: 0;
    transform: translateY(14px) scale(0.98);
  }

  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes card-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ========================================
   Tablet
======================================== */

@media (max-width: 1000px) {
  .hero-inner {
    gap: 35px;
  }

  .hero-decoration {
    flex-basis: 250px;
    width: 250px;
    transform: scale(0.9);
    transform-origin: right center;
  }

  .steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .step-connector {
    display: none;
  }
}

/* ========================================
   Mobile
======================================== */

@media (max-width: 760px) {
  .hero {
    padding: 58px 0 64px;
  }

  .hero-inner {
    display: block;
  }

  .hero-decoration {
    display: none;
  }

  .hero-actions {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
  }

  .hero-button {
    width: 100%;
  }

  .steps {
    grid-template-columns: 1fr;
  }

  .step-card {
    min-height: auto;
    gap: 20px;
  }

  .landlord-section {
    grid-template-columns: 1fr;

    gap: 30px;

    margin-top: 56px;
  }

  .landlord-button {
    width: 100%;
  }

  .closing {
    align-items: stretch;
    flex-direction: column;
  }

  .closing .btn {
    width: 100%;
  }
}

/* ========================================
   Small Mobile
======================================== */

@media (max-width: 480px) {
  .content {
    padding-bottom: 56px;
  }

  .landlord-section {
    padding: 23px;
    border-radius: 14px;
  }

  .closing-copy {
    align-items: flex-start;
  }

  .closing-icon {
    width: 40px;
    height: 40px;
    flex-basis: 40px;
  }
}

/* ========================================
   Reduced Motion
======================================== */

@media (prefers-reduced-motion: reduce) {
  .hero-content,
  .hero-decoration,
  .step-card {
    animation: none;
  }

  .step-card,
  .landlord-steps li,
  .hero-button svg,
  .landlord-button svg,
  .closing .btn svg,
  .text-link {
    transition: none;
  }

  .step-card:hover,
  .landlord-steps li:hover {
    transform: none;
  }
}
</style>
