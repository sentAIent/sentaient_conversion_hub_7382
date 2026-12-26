import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';

import Button from '../../../components/ui/Button';
import { openMayaConcierge } from '../../../services/mayaEngine';

const SolutionTheater = ({ solution, isActive, onActivate, autoPlaySignal = 0, onCalculateRoi, onAskMaya }) => {
  const [demoStep, setDemoStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const totalSteps = solution?.demoSteps?.length || 1;

  useEffect(() => {
    setDemoStep(0);
    setIsPlaying(false);
  }, [solution?.id]);

  useEffect(() => {
    if (autoPlaySignal > 0) {
      setDemoStep(0);
      setIsPlaying(true);
    }
  }, [autoPlaySignal]);

  useEffect(() => {
    if (!isPlaying || !isActive || isHovered || totalSteps <= 1) return undefined;
    const interval = setInterval(() => {
      setDemoStep((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 5500);
    return () => clearInterval(interval);
  }, [isPlaying, isActive, isHovered, totalSteps]);

  const handlePlayDemo = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (demoStep >= totalSteps - 1) {
        setDemoStep(0);
      }
      setIsPlaying(true);
    }
    if (!isActive) {
      onActivate();
    }
  };

  const handleSelectStep = (idx) => {
    setIsPlaying(false);
    setDemoStep(Math.max(0, Math.min(totalSteps - 1, idx)));
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`bg-card rounded-xl border transition-all duration-300 ${
        isActive ? 'border-primary shadow-brand' : 'border-border hover:border-primary/50'
      }`}
    >
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              }`}>
              <Icon name={solution?.icon} size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-foreground">{solution?.title}</h3>
              <p className="text-sm text-muted-foreground">{solution?.subtitle}</p>
            </div>
          </div>
          <Button
            variant={isPlaying ? "destructive" : "default"}
            size="sm"
            iconName={isPlaying ? "Pause" : demoStep >= totalSteps - 1 ? "RotateCcw" : "Play"}
            iconPosition="left"
            onClick={handlePlayDemo}
          >
            {isPlaying ? 'Pause' : demoStep >= totalSteps - 1 ? 'Replay' : 'Demo'}
          </Button>
        </div>
        <p className="text-muted-foreground">{solution?.description}</p>
      </div>
      {/* Demo Area */}
      <div className="p-6">
        <div className="bg-muted rounded-lg p-4 mb-4 min-h-[340px] flex flex-col justify-between relative overflow-hidden">
          {isActive ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-muted-foreground">
                    Live Demo - Step {demoStep + 1} of {totalSteps}
                  </span>
                  <div className="flex items-center gap-2">
                    {solution?.demoSteps?.map((_, index) => (
                      <button
                        key={index}
                        type="button"
                        aria-label={`View step ${index + 1}`}
                        onClick={() => handleSelectStep(index)}
                        className={`w-2.5 h-2.5 rounded-full transition-colors cursor-pointer ${
                          index === demoStep ? 'bg-primary' : 'bg-border hover:bg-primary/50'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="bg-background rounded-lg p-4 border">
                  <h4 className="font-semibold text-foreground mb-2">
                    {solution?.demoSteps?.[demoStep]?.title}
                  </h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    {solution?.demoSteps?.[demoStep]?.description}
                  </p>

                  {/* Interactive Demo Content */}
                  <div className="bg-muted/50 rounded-lg p-3 font-mono text-sm whitespace-pre-line">
                    {solution?.demoSteps?.[demoStep]?.content}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <Button
                  variant="outline"
                  size="sm"
                  iconName="ChevronLeft"
                  iconPosition="left"
                  disabled={demoStep === 0}
                  onClick={() => handleSelectStep(demoStep - 1)}
                >
                  Prev
                </Button>
                <span className="text-[11px] text-muted-foreground">
                  {isPlaying ? (isHovered ? 'Paused on hover' : 'Auto-playing walkthrough') : 'Manual navigation'}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  iconName="ChevronRight"
                  iconPosition="right"
                  disabled={demoStep >= totalSteps - 1}
                  onClick={() => handleSelectStep(demoStep + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Icon name="Play" size={48} className="text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Click Demo to start interactive experience</p>
              </div>
            </div>
          )}
        </div>

        {/* Key Benefits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {solution?.benefits?.map((benefit, index) => (
            <div key={index} className="text-center p-3 bg-muted/50 rounded-lg">
              <Icon name={benefit?.icon} size={20} className="text-primary mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">{benefit?.title}</p>
              <p className="text-xs text-muted-foreground mt-1">{benefit?.value}</p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            variant="outline"
            size="sm"
            iconName="Calculator"
            iconPosition="left"
            className="flex-1"
            onClick={onCalculateRoi}
          >
            Calculate ROI
          </Button>
          <Button
            variant="default"
            size="sm"
            iconName="MessageCircle"
            iconPosition="left"
            className="flex-1 bg-foreground text-conversion hover:bg-foreground/90 border-foreground"
            onClick={() =>
              onAskMaya
                ? onAskMaya(solution)
                : openMayaConcierge({
                    prompt: `Tell me how ${solution?.title || 'your AI solutions'} works, expected ROI, pricing, and how I can deploy it for my business.`,
                  })
            }
          >
            Ask Maya About This
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SolutionTheater;