import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main>
      <nav class="nav"><a class="brand" href="#">for us <span>♥</span></a><span class="nav-note">A little something for you</span></nav>

      <section class="hero">
        <div class="hero-image"></div><div class="hero-shade"></div>
        <div class="hero-content">
          <p class="eyebrow">TO MY FAVOURITE PERSON</p>
          <div class="tiny-heart">♡</div>
          <h1>Another year<br><em>of us.</em></h1>
          <p class="hero-copy">Seven years of memories, a thousand little moments,<br class="desktop"> and still my favourite story is the one we're writing.</p>
          <a class="scroll-link" href="#our-story">SCROLL A LITTLE <span>↓</span></a>
        </div>
        <span class="hero-year">20<span>27</span></span>
      </section>

      <section class="intro section" id="our-story">
        <p class="eyebrow">CHAPTER 08 · A NEW BEGINNING</p>
        <h2>Some stories are<br><em>worth choosing,</em> again and again.</h2>
        <p class="body-copy">Seven years. So many versions of us. We've had our sunshine days and our cloudy ones, we've learned, changed, found our way through, and collected memories that will always mean something. Through it all, I'm grateful our paths crossed — and that we still get to write this story together.</p>
        <div class="stats"><div><strong>7</strong><span>YEARS OF US</span></div><i>✳</i><div><strong>∞</strong><span>MORE MEMORIES</span></div><i>✳</i><div><strong>1</strong><span>FAVOURITE PERSON</span></div></div>
      </section>

      <section class="memory">
        <div class="memory-photo"></div>
        <div class="memory-copy"><p class="eyebrow">THE LITTLE THINGS</p><h2>It's never just<br>the big moments.</h2><p class="body-copy">It's the random laughs, the silly conversations, the familiar comfort, the unexpected adventures and all those ordinary days that become special simply because they're shared with you.</p><p class="signature">And I hope we make a million more. <span>♡</span></p></div>
      </section>

      <section class="letter-section section">
        <p class="eyebrow">A NOTE FROM MY HEART</p>
        <div class="letter">
          <div class="letter-top"><span>✦</span><span>31 · 12 · 2026</span><span>✦</span></div>
          <h2>To my <em>love,</em></h2>
          <p>As another year begins, I just want you to know how much your presence means to me. These seven years have given us a lifetime of moments — beautiful, unexpected, challenging and unforgettable. We've grown through different seasons, and every one of them has been part of our story.</p>
          <p>I'm not wishing for a perfect year. I'm wishing for a real one — filled with more laughter, honest conversations, patience when things get difficult, little adventures, warm hugs and reasons to smile. I hope we keep understanding each other a little better, celebrating each other's wins and making space for both our dreams.</p>
          <p>Thank you for being a part of my life and for all the memories we've made. I look forward to the ones waiting for us. Here's to choosing each other, growing together and making this next chapter even more beautiful.</p>
          <p class="signoff">Happy New Year, my favourite person. <span>♥</span></p>
          <div class="letter-signature">With all my love, always.</div>
        </div>
      </section>

      <section class="wish">
        <div class="wish-photo"></div><div class="wish-overlay"></div>
        <div class="wish-content"><p class="eyebrow">HERE'S TO WHAT'S NEXT</p><h2>More love.<br>More laughter.<br><em>More us.</em></h2>
          <button type="button" (click)="revealWish()">{{ revealed ? 'A little more love, always ♥' : 'Open your little surprise ♡' }}</button>
          <p class="secret" *ngIf="revealed">No matter what this year brings, I hope we keep finding our way to each other — with softer hearts, stronger understanding and a thousand new reasons to be happy. I love you. ❤️</p>
        </div>
      </section>
      <footer><span>MADE WITH LOVE, JUST FOR YOU</span><strong>Us, always. <b>♥</b></strong><span>HAPPY NEW YEAR 2027</span></footer>
    </main>
  `
})
export class AppComponent {
  revealed = false;
  revealWish(): void { this.revealed = !this.revealed; }
}