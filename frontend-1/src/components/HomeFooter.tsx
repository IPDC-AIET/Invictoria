function FooterVisuals() {
  return (
    <div className="button-032__visuals">
      <img
        alt=""
        className="button-032__image"
        loading="lazy"
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001de755613abc128942_image%2080.avif"
      />
      <img
        alt=""
        className="button-032__image"
        loading="lazy"
        sizes="(max-width: 1191px) 100vw, 1191px"
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif"
        srcSet="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-500.avif 500w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-800.avif 800w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-1080.avif 1080w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif 1191w"
      />
      <img
        alt=""
        className="button-032__image"
        loading="lazy"
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dbe1c96a5dd04f96a_image%2078.avif"
      />
      <img
        alt=""
        className="button-032__image"
        loading="lazy"
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dfae9ae9cf7ba8e8a_image%2067.avif"
      />
      <img
        alt=""
        className="button-032__image"
        loading="lazy"
        sizes="(max-width: 1172px) 100vw, 1172px"
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif"
        srcSet="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-500.avif 500w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-800.avif 800w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-1080.avif 1080w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif 1172w"
      />
    </div>
  );
}

const FOOTER_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/timeline", label: "Timeline" },
  { href: "/about", label: "About" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/signup", label: "Work with us" },
];

const FOOTER_SOCIAL_LINKS = [
  {
    href: "https://chat.whatsapp.com/DWEYSzeokZKJo38NPuIcCx?s=cl&p=a&iam=2",
    label: "WhatsApp",
  },
  { href: "https://www.instagram.com/invictus.devs", label: "Instagram" },
  {
    href: "https://www.linkedin.com/in/invictus-project-devlopment-288020449?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    label: "Linkedin",
  },
];

/**
 * Exact replica of the HomePage footer (`g_footer_wrap`), paired with
 * `useLiveClock`, `useBackToTop`, `useNavAnimations`, and `useAuthNavSync`
 * inside `useSiteInteractions`.
 */
export function HomeFooter() {
  return (
    <footer className="g_footer_wrap" data-footer-parallax-inner="">
      <div className="g_footer_top">
        <div className="g_footer_left">
          <div className="g_footer_left-cta">
            <h2 className="g_footer_heading u-sr-only">
              Make an argument people remember.
            </h2>
            <span aria-hidden="true" className="g_footer_heading u-text-style-h2">
              Make an argument people
            </span>
            <span className="g_footer_inner">
              <span
                aria-hidden="true"
                className="g_footer_heading u-text-style-h2 is-last"
              >
                remember.
              </span>
              <a
                className="button-032 w-variant-309ce46a-2a06-954f-9b1b-d3cecd007991 w-inline-block"
                data-button-032=""
                data-cta-hover=""
                data-wf--global-link-text--variant="cta"
                href="/signup"
                data-barba-prevent="self"
              >
                <span className="button-032__bg w-variant-309ce46a-2a06-954f-9b1b-d3cecd007991" />
                <span className="button-032__inner w-variant-309ce46a-2a06-954f-9b1b-d3cecd007991">
                  <FooterVisuals />
                  <span
                    className="button-032__text w-variant-309ce46a-2a06-954f-9b1b-d3cecd007991"
                    data-button-032-text=""
                  >
                    Register NOW
                  </span>
                </span>
              </a>
            </span>
          </div>

          <div className="g_footer_left-email">
            <p className="g_footer_left-p u-text-style-small">
              Prefer email instead?
            </p>
            <a
              className="button-032 w-inline-block"
              data-button-032=""
              data-wf--global-link-text--variant="footer"
              href="mailto:invictusgrid@aiet.org.in?subject=Invictus%20Inquiry"
            >
              <span className="button-032__bg" />
              <span className="button-032__inner">
                <FooterVisuals />
                <span
                  className="button-032__text w-variant-ce92b954-cd57-fd14-7bd9-982031a191d5"
                  data-button-032-text=""
                >
                  invictusgrid@aiet.org.in
                </span>
              </span>
            </a>
          </div>
        </div>

        <div className="g_footer_aside">
          <div className="footer_aside_details">
            <span
              className="g_eyebrow_span u-text-mono u-text-style-xsmall"
              data-wf--global-eyebrow--variant="base"
            >
              Navigation
            </span>
            <nav className="footer_socials_wrap" id="">
              <ul className="footer_socials_ul">
                {FOOTER_NAV_LINKS.map((item) => (
                  <li
                    key={item.label}
                    className="footer_socials_li"
                    data-hover-highlight="link"
                  >
                    <a
                      className="button-032 w-inline-block"
                      data-button-032=""
                      data-wf--global-link-text--variant="footer"
                      href={item.href}
                    >
                      <span className="button-032__bg" />
                      <span className="button-032__inner">
                        <span
                          className="button-032__text w-variant-ce92b954-cd57-fd14-7bd9-982031a191d5"
                          data-button-032-text=""
                        >
                          {item.label}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="footer_aside_details">
            <span
              className="g_eyebrow_span u-text-mono u-text-style-xsmall"
              data-wf--global-eyebrow--variant="base"
            >
              Socials
            </span>
            <nav className="footer_socials_wrap" id="">
              <ul className="footer_socials_ul">
                {FOOTER_SOCIAL_LINKS.map((item) => (
                  <li
                    key={item.label}
                    className="footer_socials_li"
                    data-hover-highlight="link"
                  >
                    <a
                      className="button-032 w-inline-block"
                      data-button-032=""
                      data-wf--global-link-text--variant="footer"
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="button-032__bg" />
                      <span className="button-032__inner">
                        <FooterVisuals />
                        <span
                          className="button-032__text w-variant-ce92b954-cd57-fd14-7bd9-982031a191d5"
                          data-button-032-text=""
                        >
                          {item.label}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="footer_aside_details is-clock">
            <span
              className="g_eyebrow_span u-text-mono u-text-style-xsmall"
              data-wf--global-eyebrow--variant="base"
            >
              Venue
            </span>
            <div className="footer_aside_content">
              <div className="analog-clock" data-analog-clock-init="">
                <div className="analog-clock__face">
                  <svg
                    className="analog-clock__face-svg"
                    fill="none"
                    viewBox="0 0 188 188"
                    width="100%"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M94.502 188.006H93.502V181.398C93.6682 181.399 93.8345 181.402 94.001 181.402C94.168 181.402 94.3352 181.399 94.502 181.398V188.006ZM94.502 6.60645C94.3352 6.60551 94.168 6.60352 94.001 6.60352C93.8345 6.60352 93.6682 6.60552 93.502 6.60645V0H94.502V6.60645Z"
                      fill="currentColor"
                    />
                    <path
                      d="M49.8613 169.453C50.1487 169.621 50.4371 169.788 50.7266 169.954L47.4326 175.661L46.5664 175.161L49.8613 169.453ZM141.436 12.8433L138.139 18.5522C137.851 18.3837 137.563 18.2166 137.273 18.0513L140.569 12.3433L141.436 12.8433Z"
                      fill="currentColor"
                    />
                    <path
                      d="M18.0498 137.275C18.2151 137.565 18.3823 137.853 18.5508 138.141L12.8438 141.437L12.3438 140.57L18.0498 137.275ZM175.661 47.4336L169.952 50.7295C169.787 50.44 169.62 50.1517 169.451 49.8643L175.162 46.5674L175.661 47.4336Z"
                      fill="currentColor"
                    />
                    <path
                      d="M6.60156 94.0029C6.60156 94.1694 6.60356 94.3357 6.60449 94.502H0V93.502H6.60449C6.60356 93.6688 6.60156 93.8358 6.60156 94.0029ZM188.006 94.502H181.397C181.398 94.3357 181.401 94.1694 181.401 94.0029C181.401 93.8358 181.398 93.6688 181.397 93.502H188.006V94.502Z"
                      fill="currentColor"
                    />
                    <path
                      d="M175.663 140.57L175.163 141.437L169.453 138.14C169.622 137.852 169.789 137.563 169.954 137.273L175.663 140.57ZM18.5527 49.8623C18.3842 50.1497 18.2171 50.438 18.0518 50.7275L12.3457 47.4336L12.8457 46.5674L18.5527 49.8623Z"
                      fill="currentColor"
                    />
                    <path
                      d="M141.438 175.161L140.572 175.662L137.275 169.953C137.565 169.787 137.854 169.619 138.142 169.451L141.438 175.161ZM50.7295 18.0493C50.4398 18.2147 50.1518 18.3827 49.8643 18.5513L46.5693 12.8433L47.4355 12.3433L50.7295 18.0493Z"
                      fill="currentColor"
                    />
                  </svg>
                  <div className="analog-clock__minute" data-analog-clock-minute="">
                    <div className="analog-clock__minute-hand" />
                  </div>
                  <div className="analog-clock__hour" data-analog-clock-hour="">
                    <div className="analog-clock__hour-center" />
                    <div className="analog-clock__hour-hand" />
                  </div>
                  <div className="analog-clock__second" data-analog-clock-second="">
                    <div className="analog-clock__second-center" />
                    <div className="analog-clock__second-hand" />
                  </div>
                </div>
              </div>
              <h3 className="footer_aside_heading u-text-style-h5">
                Alva&apos;s Institute of Engineering &amp; Technology, Mijar,
                Moodbidri, Mangalore
              </h3>
              <div className="footer_aside_contain">
                <span className="footer_aside_time is-time" data-footer-time="">
                  03:18PM
                </span>
                <span className="footer_aside_time" data-footer-date="">
                  Monday, Nov 30 (GMT+05:30)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="g_footer_bottom">
        <div className="g_footer_logo">
          <img
            alt="IPDC Logo"
            src="/logo.png"
            className="g_footer_logo_img"
          />
          <span className="g_footer_wordmark" aria-label="Invictoria">
            invictoria
          </span>
        </div>

        <div className="g_footer_details u-grid-custom">
          <div
            className="g_footer_details-left"
            id="w-node-_7889baa0-b521-ffd9-f5eb-c9c8fd65cfd3-fd65cf82"
          >
            <span className="g_footer_detail-span u-text-style-small is-grey">
              Website version 3.0&nbsp;&nbsp;/{" "}
            </span>
            <button
              type="button"
              className="g_footer_to-top is-top u-text-style-small"
              data-hover-highlight="link"
              id="to-top"
            >
              <span className="g_footer_detail-span u-text-style-small">
                Back to top ↑
              </span>
            </button>
          </div>
          <div
            className="g_footer_details-middle"
            id="w-node-_7889baa0-b521-ffd9-f5eb-c9c8fd65cfd9-fd65cf82"
          >
            <span className="g_footer_detail-span u-text-style-small">© </span>
            <span className="g_footer_detail-span u-text-style-small" data-footer-year="">
              2026
            </span>
            <span className="g_footer_detail-span u-text-style-small">
              &nbsp;All rights reserved, Invictoria Debate Championship.
            </span>
          </div>
          <div className="g_footer_details-right">
            <a
              className="button-032 w-inline-block"
              data-button-032=""
              data-wf--global-link-text--variant="footer"
              href="/about"
            >
              <span className="button-032__bg" />
              <span className="button-032__inner">
                <span
                  className="button-032__text w-variant-2eab0d25-8cca-67d2-b79c-e8a8e04162fb"
                  data-button-032-text=""
                >
                  Site Credits
                </span>
              </span>
            </a>
          </div>
        </div>
      </div>

      <div className="g_footer_css w-embed">
        <style
          dangerouslySetInnerHTML={{
            __html: "\n  .footer_time_period {\n\tmargin-left: 0.2em;\n  }\n",
          }}
        />
      </div>
    </footer>
  );
}
