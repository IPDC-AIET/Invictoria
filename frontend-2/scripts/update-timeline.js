const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, '..', 'frontend-2', 'public', 'timeline-content.html');
const oldHtml = fs.readFileSync(srcPath, 'utf8');

const headerEnd = oldHtml.indexOf('</header>') + '</header>'.length;
const footerStart = oldHtml.indexOf('<footer');

const headerPart = oldHtml.slice(0, headerEnd);
const footerPart = oldHtml.slice(footerStart);

const newMain = `
<main class="page_main" style="background-color: #fefcf6; color: #161716; padding-bottom: 140px; overflow-x: hidden;">

  <style>
    .timeline_container {
      max-width: min(94vw, 1540px);
      width: 100%;
      margin: 0 auto;
      padding-left: clamp(20px, 3.5vw, 48px);
      padding-right: clamp(20px, 3.5vw, 48px);
    }

    .timeline_hero_section {
      padding: clamp(60px, 7vw, 100px) clamp(20px, 3.5vw, 48px) 50px clamp(20px, 3.5vw, 48px);
      max-width: min(94vw, 1540px);
      width: 100%;
      margin: 0 auto;
      text-align: left;
    }

    .timeline_day_section {
      margin-bottom: 90px;
    }

    .timeline_day_header {
      display: flex;
      align-items: baseline;
      gap: 18px;
      border-bottom: 2.5px solid #161716;
      padding-bottom: 16px;
      margin-bottom: 40px;
    }

    /* Stacking Layer Animation Cards Deck */
    .timeline_day_cards {
      position: relative;
      display: flex;
      flex-direction: column;
      padding-bottom: 60px;
    }

    /* Big Layered Cards - Pure Clean Look, Zero Orange Glow */
    .timeline_card_layer {
      position: sticky;
      top: calc(90px + (var(--card-index, 1) - 1) * 32px);
      z-index: var(--card-index, 1);
      margin-bottom: 32px;
      background: #ffffff;
      border-radius: 20px;
      border: 1.5px solid rgba(22, 23, 22, 0.14);
      box-shadow: 0 10px 32px -6px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.03);
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), 
                  box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1), 
                  border-color 0.25s ease;
      will-change: transform, box-shadow;
      overflow: hidden;
      cursor: default;
    }

    /* Featured / Championship rounds have crisp dark emphasis - NO orange glow */
    .timeline_card_layer.is-featured {
      border: 2px solid #161716;
      box-shadow: 0 14px 40px -8px rgba(0, 0, 0, 0.12), 0 3px 8px rgba(0, 0, 0, 0.04);
    }

    /* Break Items */
    .timeline_card_layer.is-break {
      background: #f5f4ef;
      border: 1.5px dashed rgba(22, 23, 22, 0.24);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.03);
    }

    /* Interactive Layer Hover Lift - Clean Shadow, Zero Orange Glow */
    .timeline_card_layer:hover {
      transform: translateY(-8px) scale(1.008);
      z-index: 100 !important;
      border-color: #161716;
      background: #ffffff;
      box-shadow: 0 28px 60px -12px rgba(0, 0, 0, 0.18), 0 10px 24px -4px rgba(0, 0, 0, 0.06);
    }

    /* Big Generous Inner Layout */
    .timeline_card_inner {
      display: grid;
      grid-template-columns: clamp(90px, 8vw, 130px) clamp(280px, 24vw, 380px) 1fr auto;
      gap: clamp(24px, 3vw, 44px);
      padding: clamp(34px, 3.5vw, 48px) clamp(32px, 3.8vw, 56px);
      align-items: center;
      min-height: 170px;
    }

    .timeline_num {
      font-family: monospace;
      font-size: clamp(2.4rem, 3.6vw, 3.8rem);
      font-weight: 800;
      color: #161716;
      letter-spacing: -0.04em;
      line-height: 1;
      display: flex;
      align-items: center;
    }

    .timeline_num.is-accent {
      color: #ff4500;
    }

    .timeline_num.is-muted {
      color: #8c8983;
    }

    .timeline_title_wrap {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .timeline_event_title {
      font-size: clamp(1.4rem, 2vw, 2.1rem);
      font-weight: 800;
      color: #161716;
      line-height: 1.2;
      letter-spacing: -0.03em;
    }

    .timeline_event_time {
      font-family: monospace;
      font-size: clamp(0.95rem, 1.15vw, 1.1rem);
      color: #68655e;
      font-weight: 600;
    }

    .timeline_event_time.is-highlight {
      color: #ff4500;
      font-weight: 700;
    }

    .timeline_desc {
      font-size: clamp(1.05rem, 1.25vw, 1.24rem);
      color: #383633;
      line-height: 1.6;
      font-weight: 450;
    }

    .timeline_pill_tag {
      font-family: monospace;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 9px 20px;
      border-radius: 9999px;
      background: rgba(22, 23, 22, 0.06);
      color: #161716;
      border: 1.5px solid rgba(22, 23, 22, 0.15);
      white-space: nowrap;
      text-align: center;
    }

    .timeline_pill_tag.is-dark {
      background: #161716;
      color: #ffffff;
      border-color: #161716;
    }

    .timeline_pill_tag.is-break {
      background: rgba(129, 127, 121, 0.12);
      color: #706e68;
      border-color: rgba(129, 127, 121, 0.25);
    }

    @media (max-width: 1180px) {
      .timeline_card_inner {
        grid-template-columns: 85px 280px 1fr;
        gap: 24px;
        padding: 30px 32px;
      }
      .timeline_pill_tag {
        display: none;
      }
    }

    @media (max-width: 768px) {
      .timeline_card_layer {
        position: relative;
        top: 0 !important;
        margin-bottom: 20px;
      }
      .timeline_card_inner {
        grid-template-columns: 1fr;
        gap: 16px;
        padding: 26px 24px;
        min-height: auto;
      }
      .timeline_num {
        font-size: 2rem;
      }
    }
  </style>

  <!-- Hero Header -->
  <section class="timeline_hero_section">
    <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(22, 23, 22, 0.05); border: 1px solid rgba(22, 23, 22, 0.15); padding: 7px 20px; border-radius: 9999px; margin-bottom: 24px;">
      <span style="width: 8px; height: 8px; border-radius: 50%; background-color: #ff4500; display: inline-block;"></span>
      <span style="font-family: monospace; font-size: 13px; font-weight: 700; color: #161716; text-transform: uppercase; letter-spacing: 0.12em;">Event Wise Plan &amp; Schedule</span>
    </div>

    <h1 style="font-size: clamp(3.2rem, 7.5vw, 6.2rem); font-weight: 800; line-height: 0.94; letter-spacing: -0.04em; color: #161716; margin: 0 0 24px 0;">
      InVictoria<span style="color: #ff4500;">.</span>
    </h1>

    <p style="font-size: clamp(1.15rem, 1.45vw, 1.4rem); line-height: 1.62; color: #3d3b37; max-width: 1220px; margin: 0 0 28px 0; font-weight: 500;">
      This event aims to bring together students from across the college to collaborate, innovate, and showcase their technical skills through a series of competitive events conducted in a structured and time-bound environment. <strong>&ldquo;InVictoria&rdquo;</strong> is designed to inspire the student community by promoting innovation, critical thinking, teamwork, and practical problem-solving skills.
    </p>

    <!-- Key Stats / Metadata banner spanning wide -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin-top: 36px; padding: 28px 36px; background: #eae9e5; border-radius: 16px; border: 1.5px solid rgba(22, 23, 22, 0.08);">
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #76746e; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Institution</div>
        <div style="font-size: 1.2rem; font-weight: 750; color: #161716;">Alva's Institute of Engineering &amp; Technology</div>
      </div>
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #76746e; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Structure</div>
        <div style="font-size: 1.2rem; font-weight: 750; color: #161716;">4 Competitive Rounds · 3 Stages</div>
      </div>
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #76746e; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Duration</div>
        <div style="font-size: 1.2rem; font-weight: 750; color: #ff4500;">2 Days (Nov 4 &amp; 5, 2026)</div>
      </div>
    </div>
  </section>

  <!-- Timeline Cards Section (Wide Container with Layer Animation) -->
  <section class="timeline_container">

    <!-- DAY 1 -->
    <div class="timeline_day_section">
      <div class="timeline_day_header">
        <h2 style="font-size: clamp(2.2rem, 4vw, 3.2rem); font-weight: 800; letter-spacing: -0.03em; color: #161716; margin: 0;">
          Day 1
        </h2>
        <span style="font-family: monospace; font-size: clamp(1.05rem, 1.35vw, 1.3rem); color: #ff4500; font-weight: 700;">
          — 4th November 2026 (Friday)
        </span>
      </div>

      <!-- Schedule Items: Sticky Stacking Layer Cards Deck -->
      <div class="timeline_day_cards">

        <!-- Item 01 -->
        <div class="timeline_card_layer" style="--card-index: 1;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">01</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Inauguration Ceremony</div>
              <div class="timeline_event_time">9:00 AM – 9:45 AM</div>
            </div>
            <div class="timeline_desc">
              Formal inauguration, welcome address, and event briefing.
            </div>
            <div class="timeline_pill_tag">Ceremony</div>
          </div>
        </div>

        <!-- Item 02 -->
        <div class="timeline_card_layer" style="--card-index: 2;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">02</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Events Commence</div>
              <div class="timeline_event_time">9:00 AM – 9:45 AM</div>
            </div>
            <div class="timeline_desc">
              Official commencement of all 4 Rounds across departments and tracks.
            </div>
            <div class="timeline_pill_tag">Kickoff</div>
          </div>
        </div>

        <!-- Item 03 (Round 1 - Elimination) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 3;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">03</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Round 1 (Idea Ignition)</div>
              <div class="timeline_event_time is-highlight">10:00 AM</div>
            </div>
            <div class="timeline_desc">
              <strong>Elimination Round</strong> — High-intensity individual round evaluating core conceptual and problem-solving fundamentals.
            </div>
            <div class="timeline_pill_tag is-dark">Elimination</div>
          </div>
        </div>

        <!-- Item 04 (Break) -->
        <div class="timeline_card_layer is-break" style="--card-index: 4;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">04</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #62605a;">Short Break</div>
              <div class="timeline_event_time">10:00 AM onwards</div>
            </div>
            <div class="timeline_desc" style="color: #62605a;">
              Short Break for Participants and track refreshments.
            </div>
            <div class="timeline_pill_tag is-break">Intermission</div>
          </div>
        </div>

        <!-- Item 05 (Round 2 - Preliminary) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 5;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">05</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Round 2 (Preliminary)</div>
              <div class="timeline_event_time is-highlight">Rapid Fire</div>
            </div>
            <div class="timeline_desc">
              <strong>TECH BLITZ</strong> — Rapid-fire technical elimination challenge testing speed, precision, and quick problem-solving.
            </div>
            <div class="timeline_pill_tag is-dark">Preliminary</div>
          </div>
        </div>

        <!-- Item 06 (Lunch) -->
        <div class="timeline_card_layer is-break" style="--card-index: 6;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">06</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #62605a;">Lunch Break</div>
              <div class="timeline_event_time">Midday</div>
            </div>
            <div class="timeline_desc" style="color: #62605a;">
              Lunch Break for all registered participants, mentors, and organizing staff.
            </div>
            <div class="timeline_pill_tag is-break">Lunch</div>
          </div>
        </div>

        <!-- Item 07 (Round 3 - Semifinal) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 7;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">07</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Round 3 Continues (Semifinal)</div>
              <div class="timeline_event_time is-highlight">The Battle of Brains</div>
            </div>
            <div class="timeline_desc">
              <strong>CLASH OF CONCEPTS</strong> — In-depth technical semifinal showdown determining the qualified finalists for Day 2.
            </div>
            <div class="timeline_pill_tag is-dark">Semifinal</div>
          </div>
        </div>

      </div>

      <!-- Day 1 Note -->
      <div style="margin-top: 20px; padding: 24px 32px; background: rgba(22, 23, 22, 0.04); border-left: 4px solid #161716; border-radius: 8px; font-size: 1.05rem; line-height: 1.6; color: #43413d;">
        <strong style="color: #161716;">Note:</strong> The official names of the 4 Rounds will be finalized and announced prior to the event. Categories include technical quizzes, coding challenges, project showcases, presentations and similar technical activities.
      </div>
    </div>

    <!-- DAY 2 -->
    <div class="timeline_day_section" style="margin-bottom: 50px;">
      <div class="timeline_day_header">
        <h2 style="font-size: clamp(2.2rem, 4vw, 3.2rem); font-weight: 800; letter-spacing: -0.03em; color: #161716; margin: 0;">
          Day 2
        </h2>
        <span style="font-family: monospace; font-size: clamp(1.05rem, 1.35vw, 1.3rem); color: #ff4500; font-weight: 700;">
          — 5th November 2026 (Saturday)
        </span>
      </div>

      <!-- Day 2 Cards: Sticky Stacking Layer Cards Deck -->
      <div class="timeline_day_cards">

        <!-- Day 2 Item 01 (Grand Finals) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 1;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">01</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="font-size: clamp(1.5rem, 2.2vw, 2.3rem);">Round 4 (Finals)</div>
              <div class="timeline_event_time is-highlight">9:00 AM – 11:00 AM</div>
            </div>
            <div class="timeline_desc" style="font-size: clamp(1.1rem, 1.3vw, 1.3rem); font-weight: 600; color: #161716;">
              Championship Final &mdash; <strong>Tech Knockout</strong>. The pinnacle championship battle for ultimate technical supremacy.
            </div>
            <div class="timeline_pill_tag is-dark">Championship</div>
          </div>
        </div>

        <!-- Day 2 Item 02 (Break) -->
        <div class="timeline_card_layer is-break" style="--card-index: 2;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">02</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #62605a;">Short Break</div>
              <div class="timeline_event_time">Post-Finals</div>
            </div>
            <div class="timeline_desc" style="color: #62605a;">
              Short Break for Participants, Judges deliberation, and score tallying.
            </div>
            <div class="timeline_pill_tag is-break">Intermission</div>
          </div>
        </div>

        <!-- Day 2 Item 03 (Valedictory) -->
        <div class="timeline_card_layer" style="--card-index: 3;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-accent">03</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Valedictory Ceremony</div>
              <div class="timeline_event_time">Grand Concluding Event</div>
            </div>
            <div class="timeline_desc">
              Prize distribution, formal closing address, trophy awards, and vote of thanks.
            </div>
            <div class="timeline_pill_tag">Valedictory</div>
          </div>
        </div>

      </div>
    </div>

  </section>

  <!-- Dynamic Card Stacking Layer Script -->
  <script>
    (function initCardLayerAnimation() {
      function updateLayers() {
        if (window.innerWidth <= 768) return;
        var cardGroups = document.querySelectorAll('.timeline_day_cards');
        cardGroups.forEach(function(group) {
          var cards = group.querySelectorAll('.timeline_card_layer');
          var total = cards.length;
          cards.forEach(function(card, idx) {
            var rect = card.getBoundingClientRect();
            var stickyTop = 90 + idx * 32;
            var isStuck = rect.top <= (stickyTop + 4);
            if (isStuck && idx < total - 1) {
              var nextCard = cards[idx + 1];
              var nextRect = nextCard.getBoundingClientRect();
              var distance = nextRect.top - rect.top;
              if (distance < 200) {
                var progress = Math.max(0, Math.min(1, 1 - (distance / 200)));
                var scale = 1 - (progress * 0.035);
                var opacity = 1 - (progress * 0.15);
                card.style.transform = 'scale(' + scale + ')';
                card.style.opacity = opacity;
              } else {
                card.style.transform = 'scale(1)';
                card.style.opacity = '1';
              }
            } else {
              card.style.transform = '';
              card.style.opacity = '';
            }
          });
        });
      }

      window.addEventListener('scroll', updateLayers, { passive: true });
      window.addEventListener('resize', updateLayers, { passive: true });
      updateLayers();
    })();
  </script>

</main>
`;

const updatedHtml = headerPart + newMain + footerPart;

fs.writeFileSync(path.join(__dirname, '..', 'frontend-2', 'public', 'timeline-content.html'), updatedHtml, 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'public', 'timeline-content.html'), updatedHtml, 'utf8');

console.log('Successfully updated timeline-content.html with big cards, layer animation and NO orange glow!');
