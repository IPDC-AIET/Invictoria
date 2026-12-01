function NavVisuals({ includeSizes = true }: { includeSizes?: boolean }) {
  const sizesMain = includeSizes ? "(max-width: 1191px) 100vw, 1191px" : undefined;
  const sizesLast = includeSizes ? "(max-width: 1172px) 100vw, 1172px" : undefined;
  const srcSetMain = includeSizes
    ? "https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-500.avif 500w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-800.avif 800w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079-p-1080.avif 1080w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif 1191w"
    : undefined;
  const srcSetLast = includeSizes
    ? "https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-500.avif 500w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-800.avif 800w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081-p-1080.avif 1080w, https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif 1172w"
    : undefined;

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
        sizes={sizesMain}
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif"
        srcSet={srcSetMain}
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
        sizes={sizesLast}
        src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif"
        srcSet={srcSetLast}
      />
    </div>
  );
}

const MENU_LINKS = [
  { href: "/", label: "Home", includeSizes: true },
  { href: "/timeline", label: "Timeline", includeSizes: true },
  { href: "/about", label: "About", includeSizes: true },
  { href: "/leaderboard", label: "Leaderboard", includeSizes: true },
  { href: "/signin", label: "Sign In", includeSizes: false },
];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/timeline", label: "Timeline" },
  { href: "/about", label: "About" },
  { href: "/leaderboard", label: "Leaderboard" },
];

const SOCIAL_LINKS = [
  {
    href: "https://chat.whatsapp.com/DWEYSzeokZKJo38NPuIcCx?s=cl&p=a&iam=2",
    label: "WhatsApp",
  },
  { href: "https://www.instagram.com/invictus.devs", label: "IG" },
  {
    href: "https://www.linkedin.com/in/invictus-project-devlopment-288020449?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    label: "Linkedin",
  },
];

/**
 * Exact replica of the HomePage navbar and slide-in mobile menu overlay.
 * Relies on `useSiteInteractions` (`useNavAnimations`, `useActiveNav`,
 * `useAuthNavSync`, `useMenu`, `useNavbarWaveButton`, `useInternalLinks`).
 */
export function HomeNavbar() {
  return (
    <>
      <div className="menu_wrap">
        <div className="menu_contain">
          <div className="menu_links_ul">
            {MENU_LINKS.map((item) => (
              <div key={item.href} className="menu_links_li">
                <a
                  className="button-032 w-inline-block"
                  data-button-032=""
                  data-wf--global-link-text--variant="menu"
                  href={item.href}
                >
                  <span className="button-032__bg" />
                  <span className="button-032__inner">
                    <NavVisuals includeSizes={item.includeSizes} />
                    <span
                      className="button-032__text w-variant-2dbd9098-acde-8433-540d-6e6c364e6b1b"
                      data-button-032-text=""
                    >
                      {item.label}
                    </span>
                  </span>
                </a>
              </div>
            ))}
          </div>
        </div>

        <div className="menu_contain_bottom">
          <div className="menu_contain_bottom_wrap">
            <span
              className="g_eyebrow_span u-text-mono u-text-style-xsmall"
              data-wf--global-eyebrow--variant="base"
            >
              Socials
            </span>
            <nav className="footer_socials_wrap is-menu" id="">
              <ul className="footer_socials_ul is-menu">
                {SOCIAL_LINKS.map((item) => (
                  <li
                    key={item.label}
                    className="footer_socials_li"
                    data-hover-highlight="link"
                  >
                    <a
                      className="button-032 w-inline-block"
                      data-button-032=""
                      data-wf--global-link-text--variant="base"
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="button-032__bg" />
                      <span className="button-032__inner">
                        <NavVisuals />
                        <span className="button-032__text" data-button-032-text="">
                          {item.label}
                        </span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <div className="menu_contain_bottom_wrap">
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

        <div className="w-embed">
          <style
            dangerouslySetInnerHTML={{
              __html:
                "\n  .menu_links_li:has(.button-032.w--current)::after {\n    position: absolute;\n    bottom: 50%;\n    right: 100%;\n    transform: translateX(-100%) translateY(50%) rotate(-90deg);\n    content: '';\n    width: 15px;\n    height: 14px;\n    background-color: var(--swatch--accent);\n    -webkit-mask: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 6 5'%3E%3Cpath d='M5.33318 0C5.45047 0 5.5657 0.02895 5.66723 0.08402C5.76875 0.13909 5.85298 0.2183 5.91141 0.313648C5.96984 0.408997 6.00039 0.517111 6 0.627073C5.9996 0.737035 5.96826 0.844952 5.90914 0.939927L3.57663 4.6887C3.51807 4.78331 3.43406 4.86185 3.33298 4.91648C3.2319 4.9711 3.11729 4.9999 3.00062 5C2.88395 5.00009 2.76929 4.97148 2.66811 4.91702C2.56693 4.86255 2.48277 4.78415 2.42404 4.68964L0.0908585 0.939927C0.0317416 0.844952 0.000401974 0.737035 0.0000038 0.627073C-0.000394 0.517111 0.0301633 0.408997 0.0885906 0.313648C0.147018 0.218299 0.231247 0.13909 0.332772 0.08402C0.434298 0.02895 0.549526 0 0.666821 0L5.33318 0Z'/%3E%3C/svg%3E\") no-repeat center / contain;\n    mask: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 6 5'%3E%3Cpath d='M5.33318 0C5.45047 0 5.5657 0.02895 5.66723 0.08402C5.76875 0.13909 5.85298 0.2183 5.91141 0.313648C5.96984 0.408997 6.00039 0.517111 6 0.627073C5.9996 0.737035 5.96826 0.844952 5.90914 0.939927L3.57663 4.6887C3.51807 4.78331 3.43406 4.86185 3.33298 4.91648C3.2319 4.9711 3.11729 4.9999 3.00062 5C2.88395 5.00009 2.76929 4.97148 2.66811 4.91702C2.56693 4.86255 2.48277 4.78415 2.42404 4.68964L0.0908585 0.939927C0.0317416 0.844952 0.000401974 0.737035 0.0000038 0.627073C-0.000394 0.517111 0.0301633 0.408997 0.0885906 0.313648C0.147018 0.218299 0.231247 0.13909 0.332772 0.08402C0.434298 0.02895 0.549526 0 0.666821 0L5.33318 0Z'/%3E%3C/svg%3E\") no-repeat center / contain;\n  }\n",
            }}
          />
        </div>
      </div>

      <header
        className="navbar_wrap"
        data-nav=""
        data-wf--global-navbar--variant="base"
      >
        <div className="navbar_contain u-grid-custom">
          <div
            className="navbar_left_contain"
            id="w-node-_377e887b-282e-c7d8-ac33-c0e41dd25973-1dd25971"
          >
            <div className="navbar_left_link">
              <a
                className="button-032 w-inline-block"
                data-button-032=""
                data-wf--global-link-text--variant="white"
                href="/social-content"
              >
                <span className="button-032__bg" />
                <span className="button-032__inner">
                  <NavVisuals />
                  <span
                    className="button-032__text w-variant-42223c15-55d0-eebd-85da-5f77dd954e14"
                    data-button-032-text=""
                  >
                    ← Launches
                  </span>
                </span>
              </a>
            </div>
            <a
              aria-label="Return to home"
              className="navbar_home w-inline-block"
              href="/"
              id="w-node-_377e887b-282e-c7d8-ac33-c0e41dd25974-1dd25971"
              style={{ display: "flex", alignItems: "center" }}
            >
              <img
                alt="Logo"
                src="/logo.png"
                style={{
                  height: 36,
                  width: "auto",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            </a>
          </div>

          <nav
            className="navbar_links"
            id="w-node-_377e887b-282e-c7d8-ac33-c0e41dd25979-1dd25971"
          >
            <ul className="navbar_links_ul">
              {NAV_LINKS.map((item) => (
                <li key={item.href} className="navbar_links_li">
                  <a
                    className="button-032 w-inline-block"
                    data-button-032=""
                    data-wf--global-link-text--variant="base"
                    href={item.href}
                  >
                    <span className="button-032__bg" />
                    <span className="button-032__inner">
                      <NavVisuals />
                      <span className="button-032__text" data-button-032-text="">
                        {item.label}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
              <li className="navbar_links_li">
                <button
                  type="button"
                  className="navbar_wave_btn"
                  data-wave-btn="true"
                  aria-pressed="false"
                  aria-label="Toggle waving line"
                >
                  <svg
                    className="navbar_wave_svg"
                    viewBox="0 0 28 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      data-wave-path="true"
                      d="M 1 8 L 27 8"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </li>
            </ul>
            <div className="navbar_bg" />
          </nav>

          <div
            className="navbar_cta_wrap u-text-style-small u-text-trim-off"
            id="w-node-_377e887b-282e-c7d8-ac33-c0e41dd25987-1dd25971"
          >
            <a
              className="button-097 w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f w-inline-block"
              data-button-097=""
              data-wf--global-button-link--variant="grey"
              href="/event-register"
              data-barba-prevent="self"
            >
              <span className="button-097__hover w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f">
                <canvas
                  className="g_image_canvas u-mix-soft-light"
                  data-canvas-overlay=""
                />
                <span className="button-097__bg is--hover w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f" />
                <span className="button-097__inner">
                  <span className="button-097__text">Register Now</span>
                </span>
              </span>
              <span aria-hidden="true" className="button-097__default">
                <span className="button-097__bg is--default w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f" />
                <span className="button-097__inner">
                  <span className="button-097__text">Register Now</span>
                </span>
              </span>
            </a>

            <a
              className="button-097 w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f w-inline-block"
              data-button-097=""
              data-wf--global-button-link--variant="grey"
              href="/signin"
              data-barba-prevent="self"
            >
              <span className="button-097__hover w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f">
                <canvas
                  className="g_image_canvas u-mix-soft-light"
                  data-canvas-overlay=""
                />
                <span className="button-097__bg is--hover w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f" />
                <span className="button-097__inner">
                  <span className="button-097__text">Sign In</span>
                </span>
              </span>
              <span aria-hidden="true" className="button-097__default">
                <span className="button-097__bg is--default w-variant-476259d1-3806-4df7-1f46-7c6d133dd23f" />
                <span className="button-097__inner">
                  <span className="button-097__text">Sign In</span>
                </span>
              </span>
            </a>

            <button className="navbar_menu_btn" data-menu-btn="">
              <span className="navbar_menu_span-wrap">
                <span className="navbar_menu_span">Menu</span>
                <span className="navbar_menu_span is-close">Close</span>
              </span>
            </button>
          </div>
        </div>

        <div className="navbar_css w-embed">
          <style
            dangerouslySetInnerHTML={{
              __html:
                '\n\n.navbar_menu_span, .navbar_menu_span.is-close {\n  transition: transform 0.4s var(--easing--default), opacity 0.2s var(--easing--default);\n}\n\n[data-navigation-status="is-active"] {\n\t& .navbar_menu_span {\n  \ttransform: translateY(-102%) rotateX(40deg);\n  \topacity: 0;\n  }\n  \n  & .navbar_menu_span.is-close {\n  \ttransform: translateY(0%) rotateX(0deg);\n  \topacity: 1;\n    \n  }\n}\n\n[data-navigation-status="is-closed"] {\n\t& .navbar_menu_span {\n  \ttransform: translateY(0%) rotateX(0deg);\n  \topacity: 1;\n      \n  }\n  & .navbar_menu_span.is-close  {\n  \ttransform: translateY(102%) rotateX(-40deg);\n  \topacity: 0;\n  }\n}\n\n',
            }}
          />
        </div>
      </header>
    </>
  );
}
