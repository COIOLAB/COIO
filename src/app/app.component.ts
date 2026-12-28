import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';

interface StoryStat {
  value: string;
  label: string;
}

interface StoryCard {
  id: string;
  kind: 'cover' | 'quote' | 'story' | 'letter' | 'wish';
  eyebrow: string;
  title?: string;
  accentTitle?: string;
  quote?: string;
  body?: string;
  paragraphs?: string[];
  signature?: string;
  dateLabel?: string;
  yearBadge?: string;
  photoClass?: 'photo-hero' | 'photo-memory' | 'photo-wish';
  stats?: StoryStat[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  template: `
    <main *ngIf="!isUnlocked" class="countdown-screen" aria-live="polite">
      <section class="countdown-panel">
        <p class="countdown-eyebrow">A LITTLE NEW YEAR SURPRISE</p>
        <h1>Our story opens<br><em>at midnight.</em></h1>
        <p class="countdown-copy">Until then, a little more time for the year we shared.</p>
        <p class="time-status" *ngIf="!timeAvailable">{{ isSyncing ? 'Checking the time online…' : 'Waiting for an internet time check…' }}</p>
        <div *ngIf="timeAvailable" class="countdown" aria-label="Time until the surprise opens">
          <div><strong>{{ remaining.days }}</strong><span>days</span></div>
          <div><strong>{{ remaining.hours }}</strong><span>hours</span></div>
          <div><strong>{{ remaining.minutes }}</strong><span>minutes</span></div>
          <div><strong>{{ remaining.seconds }}</strong><span>seconds</span></div>
        </div>
        <p class="countdown-date">JANUARY 1, 2027 · 12:00 AM IST</p>
      </section>
    </main>

    <div *ngIf="isUnlocked" class="app-shell">
      <header class="top-bar">
        <a class="brand" href="#" (click)="goTo(0, $event)">for us <span>♥</span></a>
        <div class="top-meta">
          <span class="nav-note">7 YEARS · NYE 2027</span>
          <span class="deck-counter">{{ currentIndex + 1 | number:'2.0-0' }} / {{ cards.length | number:'2.0-0' }}</span>
        </div>
      </header>

      <main class="stage" aria-label="New Year story cards">
        <div class="pane-frame">
          <div class="story-bars" role="tablist" aria-label="Story progress">
            <button
              *ngFor="let card of cards; let i = index"
              type="button"
              class="story-bar"
              [class.is-done]="i < currentIndex"
              [class.is-active]="i === currentIndex"
              [attr.aria-label]="'Go to card ' + (i + 1) + ': ' + card.eyebrow"
              [attr.aria-selected]="i === currentIndex"
              (click)="goTo(i)">
              <span></span>
            </button>
          </div>

          <div class="deck">
            <button
              type="button"
              class="edge-arrow edge-prev"
              [disabled]="currentIndex === 0 || isAnimating"
              aria-label="Previous card"
              (click)="prev()">
              ‹
            </button>

            <ng-container *ngFor="let card of cards; let i = index">
              <article
                *ngIf="isCardVisible(i)"
                class="story-card"
                [class.card-cover]="card.kind === 'cover'"
                [class.card-quote]="card.kind === 'quote'"
                [class.card-story]="card.kind === 'story'"
                [class.card-letter]="card.kind === 'letter'"
                [class.card-wish]="card.kind === 'wish'"
                [class.is-active]="i === currentIndex"
                [class.is-dragging]="i === currentIndex && isDragging"
                [class.is-exiting]="i === currentIndex && exitDirection !== null"
                [style.zIndex]="cards.length - i"
                [style.transform]="getCardTransform(i)"
                [style.opacity]="getCardOpacity(i)"
                (pointerdown)="onPointerDown($event, i)"
                (pointermove)="onPointerMove($event)"
                (pointerup)="onPointerUp($event)"
                (pointercancel)="onPointerCancel()"
                (dblclick)="toggleLike(card.id)">

                <div *ngIf="card.photoClass" class="card-bg" [ngClass]="card.photoClass"></div>
                <div *ngIf="card.photoClass" class="card-shade"></div>

                <div class="swipe-pill swipe-next" *ngIf="i === currentIndex && dragX < -28">
                  {{ currentIndex === cards.length - 1 ? 'REPLAY ↺' : 'NEXT ♥' }}
                </div>
                <div class="swipe-pill swipe-back" *ngIf="i === currentIndex && dragX > 28">
                  {{ currentIndex === 0 ? 'START' : 'BACK ♡' }}
                </div>

                <div class="floating-heart" *ngIf="heartPulseId === card.id">♥</div>

                <div class="card-inner" [class.letter-scroll]="card.kind === 'letter'">
                  <p class="eyebrow">{{ card.eyebrow }}</p>

                  <!-- Cover card -->
                  <ng-container *ngIf="card.kind === 'cover'">
                    <div class="tiny-heart">♡</div>
                    <h1>{{ card.title }}<br><em>{{ card.accentTitle }}</em></h1>
                    <p class="card-copy">{{ card.body }}</p>
                    <div class="cover-footer">
                      <span class="year-pill">20<span>27</span></span>
                      <span class="swipe-cue">Swipe left or tap ›</span>
                    </div>
                  </ng-container>

                  <!-- Quote card -->
                  <ng-container *ngIf="card.kind === 'quote'">
                    <div class="quote-mark">“</div>
                    <blockquote class="quote-text">{{ card.quote }}</blockquote>
                    <p class="card-copy muted">{{ card.body }}</p>
                    <div class="quote-divider"><span>✦</span></div>
                  </ng-container>

                  <!-- Story & stats card -->
                  <ng-container *ngIf="card.kind === 'story'">
                    <h2>{{ card.title }}<br><em>{{ card.accentTitle }}</em></h2>
                    <p class="card-copy muted">{{ card.body }}</p>
                    <div class="stats" *ngIf="card.stats">
                      <ng-container *ngFor="let stat of card.stats; let last = last">
                        <div class="stat-item">
                          <strong>{{ stat.value }}</strong>
                          <span>{{ stat.label }}</span>
                        </div>
                        <i *ngIf="!last">✳</i>
                      </ng-container>
                    </div>
                  </ng-container>

                  <!-- Letter card -->
                  <ng-container *ngIf="card.kind === 'letter'">
                    <div class="letter-sheet">
                      <div class="letter-top">
                        <span>✦</span>
                        <span>{{ card.dateLabel }}</span>
                        <span>✦</span>
                      </div>
                      <h2>{{ card.title }} <em>{{ card.accentTitle }}</em></h2>
                      <p *ngFor="let paragraph of card.paragraphs">{{ paragraph }}</p>
                      <p class="signoff">{{ card.signature }} <span>♥</span></p>
                      <div class="letter-signature">With all my love, always.</div>
                    </div>
                  </ng-container>

                  <!-- Surprise finale card -->
                  <ng-container *ngIf="card.kind === 'wish'">
                    <h2>{{ card.title }}<br><em>{{ card.accentTitle }}</em></h2>
                    <button type="button" class="wish-btn" (click)="revealWish()">
                      {{ revealed ? 'A little more love, always ♥' : 'Open your little surprise ♡' }}
                    </button>
                    <p class="secret" *ngIf="revealed">{{ card.body }}</p>
                    <button
                      *ngIf="revealed"
                      type="button"
                      class="replay-link"
                      (click)="goTo(0)">
                      Read from the start ↺
                    </button>
                  </ng-container>
                </div>
              </article>
            </ng-container>

            <button
              type="button"
              class="edge-arrow edge-next"
              [disabled]="isAnimating"
              [attr.aria-label]="currentIndex === cards.length - 1 ? 'Start over' : 'Next card'"
              (click)="next()">
              {{ currentIndex === cards.length - 1 ? '↺' : '›' }}
            </button>
          </div>
        </div>
      </main>

      <footer class="controls">
        <div class="control-buttons">
          <button
            type="button"
            class="ctrl-btn"
            [disabled]="currentIndex === 0 || isAnimating"
            aria-label="Previous card"
            (click)="prev()">
            ← Back
          </button>

          <button
            type="button"
            class="ctrl-btn heart-btn"
            [class.is-liked]="isLiked(activeCard.id)"
            [attr.aria-pressed]="isLiked(activeCard.id)"
            aria-label="Save favourite card"
            (click)="toggleLike(activeCard.id)">
            {{ isLiked(activeCard.id) ? '♥ Saved' : '♡ Love' }}
          </button>

          <button
            type="button"
            class="ctrl-btn ctrl-primary"
            [disabled]="isAnimating"
            aria-label="Next card"
            (click)="next()">
            {{ currentIndex === cards.length - 1 ? 'Replay ↺' : 'Next →' }}
          </button>
        </div>
        <span class="hint">Swipe left for next · Swipe right for back · Use ← → keys</span>
      </footer>
    </div>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  private readonly releaseAt = Date.UTC(2026, 11, 31, 18, 30, 0);
  private countdownTimer: ReturnType<typeof setInterval> | null = null;
  private serverTimeAtSync = 0;
  private syncPerformanceTime = 0;
  private lastSyncPerformanceTime = 0;
  isSyncing = false;
  isUnlocked = false;
  timeAvailable = false;
  remaining = { days: '00', hours: '00', minutes: '00', seconds: '00' };

  readonly cards: StoryCard[] = [
    {
      id: 'cover',
      kind: 'cover',
      eyebrow: 'TO MY FAVOURITE PERSON',
      title: 'Another year',
      accentTitle: 'of us.',
      body: "Seven years of memories, a thousand little moments, and still my favourite story is the one we're writing.",
      yearBadge: '2027',
      photoClass: 'photo-hero'
    },
    {
      id: 'quote-stood-by-me',
      kind: 'quote',
      eyebrow: 'THROUGH EVERY SEASON',
      quote: 'Every year, one less friend — yet the same little girl stood by me, no matter what.',
      body: 'People drifted, circles grew smaller, and seasons changed. You stayed — steady, patient, and always in my corner.'
    },
    {
      id: 'quote-constant',
      kind: 'quote',
      eyebrow: 'THE ONLY CONSTANT',
      quote: 'Crowds got quieter with every passing year, only to show me I never needed many people — just the one who never walked away.',
      body: 'Seven years later, you are still the very first person I want to tell everything to.'
    },
    {
      id: 'story-chapter-08',
      kind: 'story',
      eyebrow: 'CHAPTER 08 · A NEW BEGINNING',
      title: 'Some stories are worth choosing,',
      accentTitle: 'again and again.',
      body: "Seven years. Sunshine days and cloudy ones — we've learned, changed, found our way through, and collected memories that will always mean everything.",
      stats: [
        { value: '7', label: 'YEARS OF US' },
        { value: '∞', label: 'MORE MEMORIES' },
        { value: '1', label: 'FAVOURITE PERSON' }
      ]
    },
    {
      id: 'quote-little-things',
      kind: 'quote',
      eyebrow: 'THE LITTLE THINGS',
      quote: 'Out of everyone who promised forever, you were the one who stayed when days got heavy.',
      body: "It's never just the big milestones — it's the random laughs, the familiar comfort, and ordinary days made special because they're shared with you.",
      photoClass: 'photo-memory'
    },
    {
      id: 'quote-hand-tighter',
      kind: 'quote',
      eyebrow: 'ALWAYS MY PERSON',
      quote: 'Every year taught me who stays when life gets quiet — and it was always you, holding my hand a little tighter.',
      body: 'Seven years down, and I would still choose that same little girl in every lifetime.'
    },
    {
      id: 'letter',
      kind: 'letter',
      eyebrow: 'A NOTE FROM MY HEART',
      dateLabel: '31 · 12 · 2026',
      title: 'To my',
      accentTitle: 'love,',
      paragraphs: [
        "As another year begins, I just want you to know how much your presence means to me. These seven years have given us a lifetime of moments — beautiful, unexpected, challenging, and unforgettable.",
        "I'm not wishing for a perfect year. I'm wishing for a real one — filled with more laughter, honest conversations, patience when things get difficult, warm hugs, and reasons to smile.",
        "Thank you for standing by me through changing circles and quiet seasons. Here's to choosing each other, growing together, and making 2027 even more beautiful."
      ],
      signature: 'Happy New Year, my favourite person.'
    },
    {
      id: 'wish',
      kind: 'wish',
      eyebrow: "HERE'S TO WHAT'S NEXT",
      title: 'More love. More laughter.',
      accentTitle: 'More us.',
      body: 'No matter what this year brings or how much the world changes, I hope we keep finding our way to each other — with softer hearts, stronger understanding, and a thousand new reasons to be happy. Happy New Year 2027. I love you Snigdha. ❤️',
      photoClass: 'photo-wish'
    }
  ];

  currentIndex = 0;
  revealed = false;
  dragX = 0;
  dragY = 0;
  isDragging = false;
  isAnimating = false;
  exitDirection: 'left' | 'right' | null = null;
  likedIds = new Set<string>();
  heartPulseId: string | null = null;

  private pointerActive = false;
  private activePointerId: number | null = null;
  private startX = 0;
  private startY = 0;
  private startTime = 0;
  private exitTimer: ReturnType<typeof setTimeout> | null = null;
  private pulseTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    void this.syncInternetTime();
    this.countdownTimer = setInterval(() => {
      this.updateCountdown();
      const elapsedSinceSync = performance.now() - this.lastSyncPerformanceTime;
      if (!this.isSyncing && (this.timeAvailable ? elapsedSinceSync >= 60000 : elapsedSinceSync >= 15000)) {
        void this.syncInternetTime();
      }
    }, 1000);
  }

  get activeCard(): StoryCard {
    return this.cards[this.currentIndex];
  }

  ngOnDestroy(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
    }
    if (this.exitTimer) {
      clearTimeout(this.exitTimer);
    }
    if (this.pulseTimer) {
      clearTimeout(this.pulseTimer);
    }
  }

  private updateCountdown(): void {
    if (!this.timeAvailable) {
      return;
    }
    const internetNow = this.serverTimeAtSync + (performance.now() - this.syncPerformanceTime);
    const secondsLeft = Math.max(0, Math.floor((this.releaseAt - internetNow) / 1000));
    if (secondsLeft === 0) {
      this.isUnlocked = true;
    }
    const pad = (value: number) => String(value).padStart(2, '0');
    this.remaining = {
      days: pad(Math.floor(secondsLeft / 86400)),
      hours: pad(Math.floor((secondsLeft % 86400) / 3600)),
      minutes: pad(Math.floor((secondsLeft % 3600) / 60)),
      seconds: pad(secondsLeft % 60)
    };
  }

  private async syncInternetTime(): Promise<void> {
    this.isSyncing = true;
    this.lastSyncPerformanceTime = performance.now();
    try {
      const response = await fetch('https://timeapi.io/api/Time/current/zone?timeZone=UTC', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error('Internet time request failed');
      }
      const time = await response.json() as { year?: number; month?: number; day?: number; hour?: number; minute?: number; seconds?: number; milliSeconds?: number };
      const fields = [time.year, time.month, time.day, time.hour, time.minute, time.seconds];
      if (fields.some((value) => typeof value !== 'number' || !Number.isFinite(value))) {
        throw new Error('Internet time response was invalid');
      }
      this.serverTimeAtSync = Date.UTC(time.year!, time.month! - 1, time.day!, time.hour!, time.minute!, time.seconds!, time.milliSeconds ?? 0);
      this.syncPerformanceTime = performance.now();
      this.lastSyncPerformanceTime = this.syncPerformanceTime;
      this.timeAvailable = true;
      this.updateCountdown();
    } catch {
      this.timeAvailable = false;
    } finally {
      this.isSyncing = false;
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prev();
    }
  }

  isCardVisible(index: number): boolean {
    return index >= this.currentIndex && index <= this.currentIndex + 2;
  }

  getCardTransform(index: number): string {
    const offset = index - this.currentIndex;
    if (offset === 0) {
      if (this.exitDirection === 'left') {
        return 'translate3d(-125%, -14px, 0) rotate(-12deg)';
      }
      if (this.exitDirection === 'right') {
        return 'translate3d(125%, -14px, 0) rotate(12deg)';
      }
      if (this.isDragging) {
        const rotation = Math.max(-14, Math.min(14, this.dragX * 0.045));
        return `translate3d(${this.dragX}px, ${this.dragY}px, 0) rotate(${rotation}deg)`;
      }
      return 'translate3d(0, 0, 0) rotate(0deg)';
    }

    const dragProgress = Math.min(1, Math.abs(this.dragX) / 180);
    const baseScale = offset === 1 ? 0.95 : 0.90;
    const targetScale = offset === 1 ? 1 : 0.95;
    const scale = this.isDragging ? baseScale + (targetScale - baseScale) * dragProgress : baseScale;
    const baseY = offset * 14;
    const targetY = (offset - 1) * 14;
    const translateY = this.isDragging ? baseY + (targetY - baseY) * dragProgress : baseY;
    return `translate3d(0, ${translateY}px, 0) scale(${scale})`;
  }

  getCardOpacity(index: number): number {
    const offset = index - this.currentIndex;
    if (offset === 0) {
      return this.exitDirection ? 0 : 1;
    }
    return offset === 1 ? 0.9 : 0.65;
  }

  onPointerDown(event: PointerEvent, index: number): void {
    if (index !== this.currentIndex || this.isAnimating || event.button !== 0) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) {
      return;
    }

    this.pointerActive = true;
    this.activePointerId = event.pointerId;
    this.startX = event.clientX;
    this.startY = event.clientY;
    this.startTime = performance.now();
    this.dragX = 0;
    this.dragY = 0;
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.pointerActive || event.pointerId !== this.activePointerId) {
      return;
    }

    const dx = event.clientX - this.startX;
    const dy = event.clientY - this.startY;

    if (!this.isDragging) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        return;
      }
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        // Yield to inner vertical scrolling on letter card if user scrolls vertically.
        this.pointerActive = false;
        this.activePointerId = null;
        return;
      }
      this.isDragging = true;
      (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    }

    // Apply gentle resistance if pulling right on the very first card.
    this.dragX = this.currentIndex === 0 && dx > 0 ? dx * 0.35 : dx;
    this.dragY = dy * 0.16;
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.pointerActive || event.pointerId !== this.activePointerId) {
      return;
    }
    const wasDragging = this.isDragging;
    const finalX = this.dragX;
    const elapsed = Math.max(1, performance.now() - this.startTime);
    const velocity = Math.abs(finalX) / elapsed;

    this.resetDragState(event.currentTarget as HTMLElement | null, event.pointerId);

    if (!wasDragging) {
      return;
    }

    const triggered = Math.abs(finalX) > 75 || (Math.abs(finalX) > 36 && velocity > 0.38);
    if (finalX < 0 && triggered) {
      this.next();
    } else if (finalX > 0 && triggered && this.currentIndex > 0) {
      this.prev();
    }
  }

  onPointerCancel(): void {
    this.resetDragState(null, null);
  }

  next(): void {
    if (this.isAnimating) {
      return;
    }
    this.animateStep('left', () => {
      this.currentIndex = (this.currentIndex + 1) % this.cards.length;
    });
  }

  prev(): void {
    if (this.isAnimating || this.currentIndex === 0) {
      return;
    }
    this.animateStep('right', () => {
      this.currentIndex = this.currentIndex - 1;
    });
  }

  goTo(index: number, event?: Event): void {
    event?.preventDefault();
    if (this.isAnimating || index < 0 || index >= this.cards.length) {
      return;
    }
    this.currentIndex = index;
    this.dragX = 0;
    this.dragY = 0;
    this.exitDirection = null;
  }

  revealWish(): void {
    this.revealed = !this.revealed;
  }

  isLiked(cardId: string): boolean {
    return this.likedIds.has(cardId);
  }

  toggleLike(cardId: string): void {
    if (this.likedIds.has(cardId)) {
      this.likedIds.delete(cardId);
      return;
    }
    this.likedIds.add(cardId);
    this.heartPulseId = cardId;
    if (this.pulseTimer) {
      clearTimeout(this.pulseTimer);
    }
    this.pulseTimer = setTimeout(() => {
      this.heartPulseId = null;
    }, 700);
  }

  private animateStep(direction: 'left' | 'right', updateIndex: () => void): void {
    this.isAnimating = true;
    this.exitDirection = direction;
    if (this.exitTimer) {
      clearTimeout(this.exitTimer);
    }
    this.exitTimer = setTimeout(() => {
      updateIndex();
      this.exitDirection = null;
      this.dragX = 0;
      this.dragY = 0;
      this.isAnimating = false;
    }, 240);
  }

  private resetDragState(element: HTMLElement | null, pointerId: number | null): void {
    if (element && pointerId !== null && element.hasPointerCapture?.(pointerId)) {
      element.releasePointerCapture(pointerId);
    }
    this.pointerActive = false;
    this.activePointerId = null;
    this.isDragging = false;
    this.dragX = 0;
    this.dragY = 0;
  }
}
