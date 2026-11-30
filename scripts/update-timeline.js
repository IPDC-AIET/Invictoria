const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, '..', 'frontend-2', 'public', 'timeline-content.html');
const oldHtml = fs.readFileSync(srcPath, 'utf8');

const headerEnd = oldHtml.indexOf('</header>') + '</header>'.length;
const footerStart = oldHtml.indexOf('<footer');

const headerPart = oldHtml.slice(0, headerEnd);
const footerPart = oldHtml.slice(footerStart);

const newMain = `
<main class="page_main" style="background-color: #fefcf6; color: #161716; padding-bottom: 120px; overflow-x: hidden;">

  <style>
    .timeline_container {
      max-width: min(94vw, 1520px);
      width: 100%;
      margin: 0 auto;
      padding-left: clamp(20px, 3.5vw, 48px);
      padding-right: clamp(20px, 3.5vw, 48px);
    }

    .timeline_hero_section {
      padding: clamp(60px, 8vw, 100px) clamp(20px, 3.5vw, 48px) 50px clamp(20px, 3.5vw, 48px);
      max-width: min(94vw, 1520px);
      width: 100%;
      margin: 0 auto;
      text-align: left;
    }

    .timeline_day_section {
      margin-bottom: 80px;
    }

    .timeline_day_header {
      display: flex;
      align-items: baseline;
      gap: 18px;
      border-bottom: 2px solid #161716;
      padding-bottom: 14px;
      margin-bottom: 36px;
    }

    .timeline_day_cards {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 18px;
      padding-bottom: 50px;
    }

    /* Stacking Layer Animation */
    .timeline_card_layer {
      position: sticky;
      top: calc(88px + (var(--card-index, 1) - 1) * 34px);
      z-index: var(--card-index, 1);
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid rgba(22, 23, 22, 0.08);
      box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.04), 0 2px 6px -1px rgba(0, 0, 0, 0.02);
      transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), 
                  box-shadow 0.4s cubic-bezier(0.16, 1, 0.3, 1), 
                  border-color 0.25s ease,
                  background-color 0.25s ease;
      will-change: transform, box-shadow;
      overflow: hidden;
      cursor: default;
    }

    .timeline_card_layer::before {
      content: "";
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      width: 5px;
      background: transparent;
      transition: background 0.3s ease;
    }

    .timeline_card_layer.is-featured {
      border: 2px solid #ff4500;
      box-shadow: 0 10px 32px -4px rgba(255, 69, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .timeline_card_layer.is-featured::before {
      background: #ff4500;
    }

    .timeline_card_layer.is-break {
      background: #f6f5f0;
      border: 1px dashed rgba(22, 23, 22, 0.22);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
    }

    /* Interactive Layer Lift */
    .timeline_card_layer:hover {
      transform: translateY(-8px) scale(1.008);
      z-index: 100 !important;
      border-color: #ff4500;
      background: #ffffff;
      box-shadow: 0 24px 50px -10px rgba(255, 69, 0, 0.22), 0 10px 24px -5px rgba(0, 0, 0, 0.08);
    }

    .timeline_card_layer:hover::before {
      background: #ff4500;
    }

    .timeline_card_inner {
      display: grid;
      grid-template-columns: 85px 320px 1fr auto;
      gap: 32px;
      padding: 26px 36px;
      align-items: center;
    }

    .timeline_num {
      font-family: monospace;
      font-size: 1.5rem;
      font-weight: 800;
      color: #ff4500;
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .timeline_num.is-muted {
      color: #92908a;
    }

    .timeline_title_wrap {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .timeline_event_title {
      font-size: clamp(1.15rem, 1.4vw, 1.35rem);
      font-weight: 700;
      color: #161716;
      line-height: 1.25;
      letter-spacing: -0.02em;
    }

    .timeline_event_time {
      font-family: monospace;
      font-size: 0.88rem;
      color: #7b7871;
      font-weight: 500;
    }

    .timeline_event_time.is-highlight {
      color: #ff4500;
      font-weight: 700;
    }

    .timeline_desc {
      font-size: clamp(0.95rem, 1.1vw, 1.05rem);
      color: #444340;
      line-height: 1.55;
    }

    .timeline_pill_tag {
      font-family: monospace;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 7px 16px;
      border-radius: 9999px;
      background: rgba(22, 23, 22, 0.05);
      color: #444340;
      border: 1px solid rgba(22, 23, 22, 0.1);
      white-space: nowrap;
      text-align: center;
    }

    .timeline_pill_tag.is-orange {
      background: rgba(255, 69, 0, 0.09);
      color: #ff4500;
      border-color: rgba(255, 69, 0, 0.28);
    }

    .timeline_pill_tag.is-break {
      background: rgba(129, 127, 121, 0.1);
      color: #817f79;
      border-color: rgba(129, 127, 121, 0.25);
    }

    @media (max-width: 1120px) {
      .timeline_card_inner {
        grid-template-columns: 75px 260px 1fr;
        gap: 20px;
        padding: 22px 28px;
      }
      .timeline_pill_tag {
        display: none;
      }
    }

    @media (max-width: 768px) {
      .timeline_card_layer {
        position: relative;
        top: 0 !important;
      }
      .timeline_card_inner {
        grid-template-columns: 1fr;
        gap: 12px;
        padding: 20px 22px;
      }
      .timeline_num {
        font-size: 1.25rem;
      }
    }
  </style>

  <!-- Hero Header -->
  <section class="timeline_hero_section">
    <div style="display: inline-flex; align-items: center; gap: 8px; background: rgba(255, 69, 0, 0.08); border: 1px solid rgba(255, 69, 0, 0.25); padding: 6px 18px; border-radius: 9999px; margin-bottom: 24px;">
      <span style="width: 8px; height: 8px; border-radius: 50%; background-color: #ff4500; display: inline-block; box-shadow: 0 0 10px #ff4500;"></span>
      <span style="font-family: monospace; font-size: 13px; font-weight: 600; color: #ff4500; text-transform: uppercase; letter-spacing: 0.12em;">Event Wise Plan &amp; Schedule</span>
    </div>

    <h1 style="font-size: clamp(3rem, 7vw, 5.8rem); font-weight: 800; line-height: 0.95; letter-spacing: -0.04em; color: #161716; margin: 0 0 24px 0;">
      InVictoria<span style="color: #ff4500;">.</span>
    </h1>

    <p style="font-size: clamp(1.1rem, 1.4vw, 1.35rem); line-height: 1.6; color: #444340; max-width: 1180px; margin: 0 0 24px 0; font-weight: 500;">
      This event aims to bring together students from across the college to collaborate, innovate, and showcase their technical skills through a series of competitive events conducted in a structured and time-bound environment. <strong>&ldquo;InVictoria&rdquo;</strong> is designed to inspire the student community by promoting innovation, critical thinking, teamwork, and practical problem-solving skills.
    </p>

    <!-- Key Stats / Metadata banner spanning wide -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; margin-top: 36px; padding: 28px 36px; background: #eae9e5; border-radius: 16px; border: 1px solid rgba(22, 23, 22, 0.08);">
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #817f79; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Institution</div>
        <div style="font-size: 1.15rem; font-weight: 700; color: #161716;">Alva's Institute of Engineering &amp; Technology</div>
      </div>
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #817f79; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Structure</div>
        <div style="font-size: 1.15rem; font-weight: 700; color: #161716;">4 Competitive Rounds · 3 Stages</div>
      </div>
      <div>
        <div style="font-family: monospace; font-size: 12px; color: #817f79; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6px;">Duration</div>
        <div style="font-size: 1.15rem; font-weight: 700; color: #ff4500;">2 Days (Nov 4 &amp; 5, 2026)</div>
      </div>
    </div>
  </section>

  <!-- Timeline Cards Section (Wide Container with Layer Animation) -->
  <section class="timeline_container">

    <!-- DAY 1 -->
    <div class="timeline_day_section">
      <div class="timeline_day_header">
        <h2 style="font-size: clamp(2rem, 3.8vw, 3rem); font-weight: 800; letter-spacing: -0.03em; color: #161716; margin: 0;">
          Day 1
        </h2>
        <span style="font-family: monospace; font-size: clamp(1rem, 1.3vw, 1.25rem); color: #ff4500; font-weight: 600;">
          — 4th November 2026 (Friday)
        </span>
      </div>

      <!-- Schedule Items: Sticky Stacking Layer Cards Deck -->
      <div class="timeline_day_cards">

        <!-- Item 01 -->
        <div class="timeline_card_layer" style="--card-index: 1;">
          <div class="timeline_card_inner">
            <div class="timeline_num">01</div>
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
            <div class="timeline_num">02</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Events Commence</div>
              <div class="timeline_event_time">9:00 AM – 9:45 AM</div>
            </div>
            <div class="timeline_desc">
              Official commencement of all 4 Rounds across departments and event tracks.
            </div>
            <div class="timeline_pill_tag">Kickoff</div>
          </div>
        </div>

        <!-- Item 03 (Round 1 - Featured) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 3;">
          <div class="timeline_card_inner">
            <div class="timeline_num">03</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #161716;">Round 1 (Idea Ignition)</div>
              <div class="timeline_event_time is-highlight">10:00 AM</div>
            </div>
            <div class="timeline_desc" style="font-weight: 500; color: #161716;">
              <strong style="color: #ff4500;">Elimination Round</strong> — High-intensity individual round evaluating core conceptual and problem-solving fundamentals.
            </div>
            <div class="timeline_pill_tag is-orange">Elimination</div>
          </div>
        </div>

        <!-- Item 04 (Break) -->
        <div class="timeline_card_layer is-break" style="--card-index: 4;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">04</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #666460;">Short Break</div>
              <div class="timeline_event_time">10:00 AM onwards</div>
            </div>
            <div class="timeline_desc" style="color: #666460;">
              Short Break for Participants and track refreshments.
            </div>
            <div class="timeline_pill_tag is-break">Intermission</div>
          </div>
        </div>

        <!-- Item 05 (Round 2 - Featured) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 5;">
          <div class="timeline_card_inner">
            <div class="timeline_num">05</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Round 2 (Preliminary)</div>
              <div class="timeline_event_time is-highlight">Rapid Fire</div>
            </div>
            <div class="timeline_desc">
              <strong style="color: #ff4500;">TECH BLITZ</strong> — Rapid-fire technical elimination challenge testing speed, precision, and quick problem-solving.
            </div>
            <div class="timeline_pill_tag is-orange">Preliminary</div>
          </div>
        </div>

        <!-- Item 06 (Lunch) -->
        <div class="timeline_card_layer is-break" style="--card-index: 6;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">06</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #666460;">Lunch Break</div>
              <div class="timeline_event_time">Midday</div>
            </div>
            <div class="timeline_desc" style="color: #666460;">
              Lunch Break for all registered participants, mentors, and organizing staff.
            </div>
            <div class="timeline_pill_tag is-break">Lunch</div>
          </div>
        </div>

        <!-- Item 07 (Round 3 - Featured) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 7;">
          <div class="timeline_card_inner">
            <div class="timeline_num">07</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title">Round 3 Continues (Semifinal)</div>
              <div class="timeline_event_time is-highlight">The Battle of Brains</div>
            </div>
            <div class="timeline_desc">
              <strong style="color: #ff4500;">CLASH OF CONCEPTS</strong> — In-depth technical semifinal showdown determining the qualified finalists for Day 2.
            </div>
            <div class="timeline_pill_tag is-orange">Semifinal</div>
          </div>
        </div>

      </div>

      <!-- Day 1 Note -->
      <div style="margin-top: 10px; padding: 22px 28px; background: rgba(255, 69, 0, 0.05); border-left: 4px solid #ff4500; border-radius: 6px; font-size: 1rem; line-height: 1.6; color: #4b4945;">
        <strong style="color: #161716;">Note:</strong> The official names of the 4 Rounds will be finalized and announced prior to the event. Categories include technical quizzes, coding challenges, project showcases, presentations and similar technical activities.
      </div>
    </div>

    <!-- DAY 2 -->
    <div class="timeline_day_section" style="margin-bottom: 40px;">
      <div class="timeline_day_header">
        <h2 style="font-size: clamp(2rem, 3.8vw, 3rem); font-weight: 800; letter-spacing: -0.03em; color: #161716; margin: 0;">
          Day 2
        </h2>
        <span style="font-family: monospace; font-size: clamp(1rem, 1.3vw, 1.25rem); color: #ff4500; font-weight: 600;">
          — 5th November 2026 (Saturday)
        </span>
      </div>

      <!-- Day 2 Cards: Sticky Stacking Layer Cards Deck -->
      <div class="timeline_day_cards">

        <!-- Day 2 Item 01 (Grand Finals) -->
        <div class="timeline_card_layer is-featured" style="--card-index: 1;">
          <div class="timeline_card_inner">
            <div class="timeline_num">01</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="font-size: 1.45rem;">Round 4 (Finals)</div>
              <div class="timeline_event_time is-highlight" style="font-size: 0.95rem;">9:00 AM – 11:00 AM</div>
            </div>
            <div class="timeline_desc" style="font-size: 1.1rem; font-weight: 600; color: #161716;">
              Championship Final &mdash; <strong style="color: #ff4500;">Tech Knockout</strong>. The pinnacle championship battle for ultimate technical supremacy.
            </div>
            <div class="timeline_pill_tag is-orange">Championship</div>
          </div>
        </div>

        <!-- Day 2 Item 02 (Break) -->
        <div class="timeline_card_layer is-break" style="--card-index: 2;">
          <div class="timeline_card_inner">
            <div class="timeline_num is-muted">02</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="color: #666460;">Short Break</div>
              <div class="timeline_event_time">Post-Finals</div>
            </div>
            <div class="timeline_desc" style="color: #666460;">
              Short Break for Participants, Judges deliberation, and score tallying.
            </div>
            <div class="timeline_pill_tag is-break">Intermission</div>
          </div>
        </div>

        <!-- Day 2 Item 03 (Valedictory) -->
        <div class="timeline_card_layer" style="--card-index: 3;">
          <div class="timeline_card_inner">
            <div class="timeline_num">03</div>
            <div class="timeline_title_wrap">
              <div class="timeline_event_title" style="font-size: 1.35rem;">Valedictory Ceremony</div>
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

</main>
`;

const updatedHtml = headerPart + newMain + footerPart;

fs.writeFileSync(path.join(__dirname, '..', 'frontend-2', 'public', 'timeline-content.html'), updatedHtml, 'utf8');
fs.writeFileSync(path.join(__dirname, '..', 'public', 'timeline-content.html'), updatedHtml, 'utf8');

console.log('Successfully written updated timeline-content.html!');
