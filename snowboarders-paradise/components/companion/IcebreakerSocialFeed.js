
// In-App Icebreaker Social Feed & Community Creator
// Post Stats Cards, Photos, Trick Videos, Likes, and Cross-Platform Sharing

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { icebreakerSocialService } from '../../services';
import { soundEngine } from '../SoundEngine';

export function IcebreakerSocialFeed({ onCreatePostRequested }) {
  const [feed, setFeed] = useState(icebreakerSocialService.getFeed());
  const [newCommentText, setNewCommentText] = useState({});
  const [activeCommentPostId, setActiveCommentPostId] = useState(null);

  useEffect(() => {
    const unsub = icebreakerSocialService.subscribe((posts) => {
      setFeed([...posts]);
    });
    return () => unsub();
  }, []);

  const handleLike = (postId) => {
    soundEngine.playPhotoFinishShutter?.();
    icebreakerSocialService.likePost(postId);
  };

  const handleAddComment = (postId) => {
    const text = newCommentText[postId];
    if (!text || !text.trim()) return;
    soundEngine.playPop?.();
    icebreakerSocialService.addComment(postId, '@you', text.trim());
    setNewCommentText(p => ({ ...p, [postId]: '' }));
    setActiveCommentPostId(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Feed Hero Bar */}
      <View style={styles.feedHero}>
        <View>
          <Text style={styles.heroTitle}>❄️ ICEBREAKER MOUNTAIN COMMUNITY</Text>
          <Text style={styles.heroSub}>Live Feed of Daily Runs, Stats Cards & Shred Clips</Text>
        </View>

        <TouchableOpacity style={styles.createPostBtn} onPress={onCreatePostRequested}>
          <Text style={styles.createPostText}>+ NEW POST</Text>
        </TouchableOpacity>
      </View>

      {/* Posts Stream */}
      {feed.map((post) => (
        <View key={post.id} style={styles.postCard}>
          {/* Post Author Header */}
          <View style={styles.authorRow}>
            <Text style={styles.avatar}>{post.avatar}</Text>
            <View style={styles.authorInfo}>
              <View style={styles.nameLine}>
                <Text style={styles.authorName}>{post.author}</Text>
                <Text style={styles.authorTag}>{post.tag}</Text>
              </View>
              <Text style={styles.locationTag}>📍 {post.resort} • {post.trail}</Text>
            </View>
            <Text style={styles.timestamp}>{post.timestamp}</Text>
          </View>

          {/* Caption */}
          <Text style={styles.caption}>{post.caption}</Text>

          {/* Stats Badge Card Media */}
          {post.mediaType === 'CARD' && post.stats && (
            <View style={styles.statsCardMedia}>
              <View style={styles.statsCardTop}>
                <Text style={styles.cardResortText}>{post.resort.toUpperCase()}</Text>
                <Text style={styles.cardConditionBadge}>{post.stats.condition || 'BLUEBIRD'}</Text>
              </View>

              <View style={styles.statsHeroRow}>
                <View>
                  <Text style={styles.cardStatLabel}>VERTICAL FEET</Text>
                  <Text style={styles.cardBigStat}>{post.stats.vertFt}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardStatLabel}>TOP SPEED</Text>
                  <Text style={[styles.cardBigStat, { color: '#38bdf8' }]}>{post.stats.topSpeed}</Text>
                </View>
              </View>

              <View style={styles.statsCardFooter}>
                <Text style={styles.footerStat}>AVG: {post.stats.avgSpeed || '32 mph'}</Text>
                <Text style={styles.footerStat}>RUNS: {post.stats.runs}</Text>
                {post.stats.runDuration && <Text style={styles.footerStat}>SPLIT: {post.stats.runDuration}</Text>}
              </View>
            </View>
          )}

          {/* Photo Media */}
          {post.mediaType === 'PHOTO' && (
            <View style={styles.photoContainer}>
              <View style={styles.simulatedPhoto}>
                <Text style={styles.photoSimText}>📷 4K Mountain Action Photo • {post.trail}</Text>
                <Text style={styles.photoSub}>{post.stats?.vertFt || '20,000 ft'} descended • {post.stats?.condition || 'POWDER'}</Text>
              </View>
            </View>
          )}

          {/* Social Engagement Actions */}
          <View style={styles.engagementRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleLike(post.id)}>
              <Text style={styles.actionIcon}>🔥</Text>
              <Text style={styles.actionCount}>{post.likes} Props</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionBtn} 
              onPress={() => setActiveCommentPostId(p => p === post.id ? null : post.id)}
            >
              <Text style={styles.actionIcon}>💬</Text>
              <Text style={styles.actionCount}>{post.comments.length} Comments</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionBtn}
              onPress={() => icebreakerSocialService.exportToExternalPlatform({
                platform: 'SYSTEM_SHARE',
                stats: post.stats || {},
                caption: post.caption,
              })}
            >
              <Text style={styles.actionIcon}>↗</Text>
              <Text style={styles.actionCount}>Share</Text>
            </TouchableOpacity>
          </View>

          {/* Comment Stream */}
          {post.comments.length > 0 && (
            <View style={styles.commentList}>
              {post.comments.map(c => (
                <View key={c.id} style={styles.commentItem}>
                  <Text style={styles.commentUser}>{c.user}: </Text>
                  <Text style={styles.commentText}>{c.text}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Add Comment Input */}
          {activeCommentPostId === post.id && (
            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder="Drop a comment on this line..."
                placeholderTextColor="#64748b"
                value={newCommentText[post.id] || ''}
                onChangeText={(text) => setNewCommentText(p => ({ ...p, [post.id]: text }))}
                onSubmitEditing={() => handleAddComment(post.id)}
              />
              <TouchableOpacity style={styles.commentSendBtn} onPress={() => handleAddComment(post.id)}>
                <Text style={styles.commentSendText}>Post</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#030712',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  feedHero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0b1329',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1e3a8a',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 1,
  },
  heroSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
  },
  createPostBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  createPostText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
  },
  postCard: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 16,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    fontSize: 28,
    marginRight: 10,
  },
  authorInfo: {
    flex: 1,
  },
  nameLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#f8fafc',
  },
  authorTag: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  locationTag: {
    fontSize: 10,
    color: '#38bdf8',
    fontWeight: '700',
    marginTop: 1,
  },
  timestamp: {
    fontSize: 10,
    color: '#64748b',
  },
  caption: {
    fontSize: 13,
    color: '#cbd5e1',
    lineHeight: 18,
    marginBottom: 12,
  },
  statsCardMedia: {
    backgroundColor: '#0b1329',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    marginBottom: 12,
  },
  statsCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardResortText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#94a3b8',
    letterSpacing: 1,
  },
  cardConditionBadge: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    color: '#38bdf8',
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statsHeroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  cardStatLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748b',
    marginBottom: 2,
  },
  cardBigStat: {
    fontSize: 26,
    fontWeight: '900',
    color: '#ffffff',
  },
  statsCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 8,
  },
  footerStat: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
  },
  photoContainer: {
    marginBottom: 12,
    borderRadius: 14,
    overflow: 'hidden',
  },
  simulatedPhoto: {
    backgroundColor: '#1e293b',
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  photoSimText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },
  photoSub: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 4,
  },
  engagementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionIcon: { fontSize: 16 },
  actionCount: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  commentList: {
    marginTop: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  commentItem: {
    flexDirection: 'row',
  },
  commentUser: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  commentText: {
    color: '#cbd5e1',
    fontSize: 11,
    flex: 1,
  },
  commentInputRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: '#fff',
    fontSize: 12,
  },
  commentSendBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: 8,
  },
  commentSendText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
});
