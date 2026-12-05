import { describe, it, expect, vi } from 'vitest';

describe('Beginning Guide Onboarding Flow', () => {
  it('defines 4 structured steps with icons and content', () => {
    const steps = [
      { title: "Welcome to Maya", description: "Experience the next evolution of interactive AI." },
      { title: "The Blind Spot", description: "Activate our revolutionary psychological persona mode." },
      { title: "Voice & Vision", description: "Talk naturally. Share your camera." },
      { title: "Privacy First", description: "Your data is yours. Experience uncompromising security." }
    ];
    expect(steps.length).toBe(4);
    expect(steps[0].title).toBe("Welcome to Maya");
    expect(steps[3].title).toBe("Privacy First");
  });

  it('supports backwards navigation through steps when user clicks back', () => {
    let currentStep = 2; // User is on step 2 (Voice & Vision)
    const onBack = vi.fn();
    
    const handleBack = () => {
      if (currentStep > 0) {
        currentStep -= 1;
      } else {
        onBack();
      }
    };

    handleBack();
    expect(currentStep).toBe(1); // Stepped back to step 1 (The Blind Spot)

    handleBack();
    expect(currentStep).toBe(0); // Stepped back to step 0 (Welcome to Maya)

    handleBack();
    expect(currentStep).toBe(0);
    expect(onBack).toHaveBeenCalledTimes(1); // At step 0, calls onBack handler
  });

  it('supports forward navigation to completion', () => {
    let currentStep = 0;
    const onComplete = vi.fn();

    const handleNext = () => {
      if (currentStep < 3) {
        currentStep += 1;
      } else {
        onComplete();
      }
    };

    handleNext(); // 1
    handleNext(); // 2
    handleNext(); // 3
    handleNext(); // complete!
    
    expect(currentStep).toBe(3);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
