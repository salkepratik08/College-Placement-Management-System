import { Component } from '@angular/core';
@Component({
  selector: 'app-campus',
  template: ` <div>
      <svg aria-hidden="true" viewBox="0 0 48 48" width="44">
        <rect width="48" height="48" rx="13" fill="white" />
        <path
          fill="#123466"
          d="M5 20l19-9 19 9-19 9zM13 26l11 5 11-5v7q-11 8-22 0zM39 22h2v11h-2z"
        /></svg
      >Placement Portal
    </div>
    <h2>Campus to career<span>.</span></h2>
    <p>One place for students, companies and placement teams to connect.</p>
    <svg class="scene" aria-hidden="true" viewBox="0 0 640 390">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stop-color="#4275ba" stop-opacity="0" />
          <stop offset="1" stop-color="#699ce0" />
        </linearGradient>
        <pattern id="windows" width="36" height="56" patternUnits="userSpaceOnUse">
          <path fill="#82ade1" d="M7 8h17v34H7z" />
          <path fill="#ffdfa4" d="M8 10h6v29H8zm9 0h6v29h-6z" />
        </pattern>
      </defs>
      <path fill="url(#sky)" d="M0 0h640v390H0z" />
      <circle cx="483" cy="100" r="54" fill="#ffdda2" />
      <path
        fill="none"
        stroke="#adcaf1"
        stroke-width="2"
        d="M40 130h140m-96-10h64m278-4h120m-32-10h74M80 68q10-2 16 6 5-9 16-9m31-18q8 0 11 6 6-7 12-6"
      />
      <path
        fill="#34629b"
        d="M0 192h45v-40h42v50h31v-28h46v52h330v-58h40v24h22v-43h48v54h36v187H0z"
      />
      <path fill="#16376a" d="M42 218h556v128H42z" />
      <path fill="url(#windows)" d="M55 224h530v110H55z" />
      <path fill="#abc9ee" d="M33 208h574v10H33zM42 275h556v5H42z" />
      <path fill="#18396f" d="M269 160v-34a51 51 0 0 1 102 0v34H269" />
      <path stroke="#b5d3ff" stroke-width="3" d="M320 76V22" />
      <path fill="#ffce80" d="M321 22l39 10-39 11z" />
      <circle cx="320" cy="112" r="22" fill="#fff2cd" />
      <path stroke="#153467" stroke-width="3" fill="none" d="M320 98v14l10 6" />
      <path fill="#0b264e" d="M188 203h264v139H188z" />
      <path fill="#9abfe8" d="M154 201l166-73 166 73v12H154z" />
      <path fill="#274d84" d="M185 195l135-58 135 58z" />
      <path fill="#112e5a" d="M236 186l84-36 84 36z" />
      @for (x of [200, 240, 280, 342, 382, 422]; track x) {
        <g [attr.transform]="'translate(' + x + ' 213)'">
          <path fill="#aecdf0" d="M0 0h21v8h-4v106h4v9H0v-9h4V8H0z" />
          <path fill="#5887c4" d="M12 8h5v106h-5z" />
        </g>
      }
      <path fill="#ffda96" d="M306 336v-57a14 14 0 0 1 28 0v57z" />
      <path fill="#87acdf" d="M176 336h288v8H176zM162 348h316v8H162zM148 360h344v8H148z" />
      @for (x of [0, 640]; track x) {
        <g [attr.transform]="x ? 'translate(640 0) scale(-1 1)' : ''" fill="#0d2a53">
          <ellipse cx="28" cy="273" rx="44" ry="111" />
          <ellipse cx="108" cy="302" rx="23" ry="68" />
          <circle cx="73" cy="346" r="49" />
          <circle cx="147" cy="372" r="31" />
        </g>
      }
      <path fill="#0d2a53" d="M0 366h640v24H0z" />
    </svg>`,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      background: linear-gradient(150deg, #081c3b, #194783);
      color: white;
    }
    div,
    h2,
    p {
      margin: 0 10%;
    }
    div {
      display: flex;
      align-items: center;
      gap: 13px;
      font-weight: 700;
      font-size: 1.35rem;
      padding: 7vh 0;
      letter-spacing: -0.03em;
    }
    h2 {
      font-size: clamp(2.1rem, 4vw, 5rem);
      letter-spacing: -0.055em;
      line-height: 1.1;
      margin-top: auto;
    }
    span {
      color: #ffda96;
    }
    p {
      max-width: 36ch;
      color: #d4e5fc;
      font-size: clamp(1rem, 1.35vw, 1.4rem);
      margin-top: 18px;
      margin-bottom: auto;
    }
    .scene {
      display: block;
      width: 100%;
    }
    @media (max-width: 800px) {
      h2,
      p,
      .scene {
        display: none;
      }
      div {
        padding: 20px 0;
        margin: auto;
        font-size: 1.15rem;
      }
    }
  `,
})
export class Campus {}
