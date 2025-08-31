// Cute 3D Female Robot Face that follows cursor
class CuteRobot {
  constructor() {
    this.robot = null;
    this.eyes = null;
    this.mouth = null;
    this.isBlinking = false;
    this.init();
  }

  init() {
    this.createRobot();
    this.addEventListeners();
    this.startBlinking();
  }

  createRobot() {
    // Create robot container
    this.robot = document.createElement('div');
    this.robot.className = 'cute-robot';
    this.robot.innerHTML = `
      <div class="robot-head">
        <div class="robot-face">
          <div class="robot-eyes">
            <div class="eye left-eye">
              <div class="eyeball">
                <div class="pupil"></div>
                <div class="shine"></div>
              </div>
              <div class="eyelid"></div>
            </div>
            <div class="eye right-eye">
              <div class="eyeball">
                <div class="pupil"></div>
                <div class="shine"></div>
              </div>
              <div class="eyelid"></div>
            </div>
          </div>
          <div class="robot-nose"></div>
          <div class="robot-mouth">
            <div class="mouth-curve"></div>
          </div>
          <div class="robot-cheeks">
            <div class="cheek left-cheek"></div>
            <div class="cheek right-cheek"></div>
          </div>
        </div>
        <div class="robot-hair">
          <div class="hair-strand"></div>
          <div class="hair-strand"></div>
          <div class="hair-strand"></div>
        </div>
      </div>
    `;

    document.body.appendChild(this.robot);
    this.eyes = this.robot.querySelectorAll('.pupil');
    this.mouth = this.robot.querySelector('.mouth-curve');
  }

  addEventListeners() {
    document.addEventListener('mousemove', (e) => this.followCursor(e));
    document.addEventListener('click', () => this.blink());
    document.addEventListener('scroll', () => this.updatePosition());
  }

  followCursor(e) {
    if (this.isBlinking) return;

    const robotRect = this.robot.getBoundingClientRect();
    const robotCenterX = robotRect.left + robotRect.width / 2;
    const robotCenterY = robotRect.top + robotRect.height / 2;

    const deltaX = e.clientX - robotCenterX;
    const deltaY = e.clientY - robotCenterY;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // Limit eye movement
    const maxDistance = 8;
    const moveX = Math.max(-maxDistance, Math.min(maxDistance, deltaX / 20));
    const moveY = Math.max(-maxDistance, Math.min(maxDistance, deltaY / 20));

    this.eyes.forEach(eye => {
      eye.style.transform = `translate(${moveX}px, ${moveY}px)`;
    });

    // Change expression based on cursor distance
    if (distance < 100) {
      this.robot.classList.add('excited');
      this.robot.classList.remove('normal');
    } else {
      this.robot.classList.add('normal');
      this.robot.classList.remove('excited');
    }
  }

  blink() {
    if (this.isBlinking) return;
    
    this.isBlinking = true;
    this.robot.classList.add('blinking');
    
    setTimeout(() => {
      this.robot.classList.remove('blinking');
      this.isBlinking = false;
    }, 200);
  }

  startBlinking() {
    setInterval(() => {
      if (Math.random() < 0.3) { // 30% chance to blink
        this.blink();
      }
    }, 3000);
  }

  updatePosition() {
    // Keep robot visible during scroll
    const scrollY = window.scrollY;
    this.robot.style.transform = `translateY(${scrollY * 0.1}px)`;
  }
}

// Initialize robot when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new CuteRobot();
});
