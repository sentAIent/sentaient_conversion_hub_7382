import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('@apollo/client', () => ({
  gql: (strings: TemplateStringsArray) => strings.join(''),
  useQuery: () => ({ data: null, loading: false }),
  useLazyQuery: () => [jest.fn().mockResolvedValue({ data: {} }), { loading: false }],
  useMutation: () => [jest.fn().mockResolvedValue({ data: {} }), { loading: false }],
}));

jest.mock('expo-image', () => {
  const React = require('react');
  return {
    Image: (props: any) => React.createElement('Image', props),
  };
});

jest.mock('../utils/haptics', () => ({
  triggerHaptic: jest.fn(),
}));

import { DoorFitCheckModal } from '../components/DoorFitCheckModal';
import { DigitalCoatCheckModal } from '../components/DigitalCoatCheckModal';
import { DJRequestModal } from '../components/DJRequestModal';
import { HangoverConciergeModal } from '../components/HangoverConciergeModal';
import { AfterpartyRadarModal } from '../components/AfterpartyRadarModal';
import { SharedBarTabModal } from '../components/SharedBarTabModal';
import { DisposableCameraModal } from '../components/DisposableCameraModal';
import { TicketResaleModal } from '../components/TicketResaleModal';
import { SoundboardClipModal } from '../components/SoundboardClipModal';
import { PromoterHubModal } from '../components/PromoterHubModal';
import { VIPTableUpsellModal } from '../components/VIPTableUpsellModal';
import { DaylightModeModal } from '../components/DaylightModeModal';
import { NightOutLedgerModal } from '../components/NightOutLedgerModal';
import { LinePulseModal } from '../components/LinePulseModal';
import { FlashSignModal } from '../components/FlashSignModal';
import { BirthdayAndDDModal } from '../components/BirthdayAndDDModal';
import { FestivalMeshModal } from '../components/FestivalMeshModal';
import { ObsidianAndRequestsModal } from '../components/ObsidianAndRequestsModal';

describe('Wave 4 Nightlife Modals', () => {
  it('renders DoorFitCheckModal when visible', () => {
    const { getByText } = render(<DoorFitCheckModal visible={true} onClose={jest.fn()} />);
    expect(getByText('Door Fit-Check')).toBeTruthy();
  });

  it('renders DigitalCoatCheckModal when visible', () => {
    const { getByText } = render(<DigitalCoatCheckModal visible={true} onClose={jest.fn()} />);
    expect(getByText('Digital Coat Check')).toBeTruthy();
  });

  it('renders DJRequestModal when visible', () => {
    const { getByText } = render(<DJRequestModal visible={true} onClose={jest.fn()} />);
    expect(getByText('Tip-to-Request')).toBeTruthy();
  });

  it('renders HangoverConciergeModal when visible', () => {
    const { getByText } = render(<HangoverConciergeModal visible={true} onClose={jest.fn()} />);
    expect(getByText('Hangover Concierge')).toBeTruthy();
  });

  it('renders all Wave 5 expansion modals when visible', () => {
    expect(render(<AfterpartyRadarModal visible={true} onClose={jest.fn()} />).getByText('Afterparty Host Radar')).toBeTruthy();
    expect(render(<SharedBarTabModal visible={true} onClose={jest.fn()} />).getByText('Live Shared Bar Tab')).toBeTruthy();
    expect(render(<DisposableCameraModal visible={true} onClose={jest.fn()} />).getByText('Disposable Film Camera')).toBeTruthy();
    expect(render(<TicketResaleModal visible={true} onClose={jest.fn()} />).getByText('Verified Pass Resale')).toBeTruthy();
    expect(render(<SoundboardClipModal visible={true} onClose={jest.fn()} />).getByText('Soundboard Moment Clip')).toBeTruthy();
    expect(render(<PromoterHubModal visible={true} onClose={jest.fn()} />).getByText('Promoter & Street Team')).toBeTruthy();
    expect(render(<VIPTableUpsellModal visible={true} onClose={jest.fn()} />).getByText('Bottle & Mixer Upsell')).toBeTruthy();
    expect(render(<DaylightModeModal visible={true} onClose={jest.fn()} />).getByText('Daylight Social Radar')).toBeTruthy();
    expect(render(<NightOutLedgerModal visible={true} onClose={jest.fn()} />).getByText('Night Out Expense Summary')).toBeTruthy();
    expect(render(<LinePulseModal visible={true} onClose={jest.fn()} />).getByText('Live Line & Cover Pulse')).toBeTruthy();
    expect(render(<FlashSignModal visible={true} onClose={jest.fn()} />).getByText('📱 105 dB BARTENDER FLASH-SIGN')).toBeTruthy();
    expect(render(<BirthdayAndDDModal visible={true} onClose={jest.fn()} />).getByText('Birthday Pool & DD Perks')).toBeTruthy();
    expect(render(<FestivalMeshModal visible={true} onClose={jest.fn()} />).getByText('Festival & Warehouse Mesh')).toBeTruthy();
    expect(render(<ObsidianAndRequestsModal visible={true} onClose={jest.fn()} />).getByText('Black Card & Patron Voice')).toBeTruthy();
  });
});
