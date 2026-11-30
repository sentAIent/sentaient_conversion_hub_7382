
// On-Mountain Companion Master View Container
// Coordinates Live Tracker, Run Map, Logbook, Social Cards, Icebreaker Feed, Lift Line, and Friend Radar

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { LiveMountainTracker } from './LiveMountainTracker';
import { MountainRunMap } from './MountainRunMap';
import { SessionLogbook } from './SessionLogbook';
import { SocialCardStudio } from './SocialCardStudio';
import { IcebreakerSocialFeed } from './IcebreakerSocialFeed';
import { ShredderLiftLine } from './ShredderLiftLine';
import { FriendRadar } from './FriendRadar';
import { mountainTrackerService } from '../../services';
import { soundEngine } from '../SoundEngine';

export function OnMountainCompanionView({ onSwitchTo3DFreeride }) {
  const [activeTab, setActiveTab] = useState('TRACKER'); // 'TRACKER', 'MAP', 'LOGBOOK', 'STUDIO', 'ICEBREAKER', 'LIFT_LINE', 'RADAR'

  const handleTabChange = (tab) => {
    soundEngine.playPop?.();
    setActiveTab(tab);
  };

  return (
    <View style={styles.container}>
      {/* Top Global Mode Navigation Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Text style={styles.appLogo}>🏂 ELEVATE</Text>
          <Text style={styles.modeBadge}>ON-MOUNTAIN COMPANION</Text>
        </View>

        <TouchableOpacity style={styles.switchModeBtn} onPress={onSwitchTo3DFreeride}>
          <Text style={styles.switchModeText}>🎮 SWITCH TO 3D FREERIDE</Text>
        </TouchableOpacity>
      </View>

      {/* Primary Sub-Navigation Tab Bar */}
      <View style={styles.subTabBarContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabBarContent}
        >
          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'TRACKER' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('TRACKER')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'TRACKER' && styles.tabTextActive]}>⏱️ LIVE TRACKER</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'MAP' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('MAP')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'MAP' && styles.tabTextActive]}>🗺️ RUN MAP</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'LOGBOOK' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('LOGBOOK')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'LOGBOOK' && styles.tabTextActive]}>📖 LOGBOOK</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'STUDIO' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('STUDIO')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'STUDIO' && styles.tabTextActive]}>🎨 CARDS</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'ICEBREAKER' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('ICEBREAKER')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'ICEBREAKER' && styles.tabTextActive]}>❄️ FEED</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'LIFT_LINE' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('LIFT_LINE')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'LIFT_LINE' && styles.tabTextActive]}>🎿 LIFT LINE</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.tabBtn, activeTab === 'RADAR' && styles.tabBtnActive]} 
            onPress={() => handleTabChange('RADAR')}
          >
            <Text numberOfLines={1} style={[styles.tabText, activeTab === 'RADAR' && styles.tabTextActive]}>📡 RADAR</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Main Sub-View Content */}
      <View style={styles.viewBody}>
        {activeTab === 'TRACKER' && (
          <LiveMountainTracker 
            onOpenMap={() => setActiveTab('MAP')}
            onOpenLogbook={() => setActiveTab('LOGBOOK')}
            onOpenSocialCard={() => setActiveTab('STUDIO')}
          />
        )}

        {activeTab === 'MAP' && (
          <MountainRunMap 
            resortId={mountainTrackerService.activeResortId}
            runs={mountainTrackerService.runs}
          />
        )}

        {activeTab === 'LOGBOOK' && (
          <SessionLogbook 
            onExportSocial={() => setActiveTab('STUDIO')}
          />
        )}

        {activeTab === 'STUDIO' && (
          <SocialCardStudio 
            onClose={() => setActiveTab('TRACKER')}
            onPostToIcebreaker={() => setActiveTab('ICEBREAKER')}
          />
        )}

        {activeTab === 'ICEBREAKER' && (
          <IcebreakerSocialFeed 
            onCreatePostRequested={() => setActiveTab('STUDIO')}
          />
        )}

        {activeTab === 'LIFT_LINE' && (
          <ShredderLiftLine />
        )}

        {activeTab === 'RADAR' && (
          <FriendRadar />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#090d16',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appLogo: {
    fontSize: 16,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  modeBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    color: '#38bdf8',
    fontSize: 9,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
  },
  switchModeBtn: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  switchModeText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  subTabBarContainer: {
    backgroundColor: '#0b1329',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  subTabBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  tabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 4,
  },
  tabBtnActive: {
    backgroundColor: '#0284c7',
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  viewBody: {
    flex: 1,
  },
});
