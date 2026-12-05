import { supabase } from '@/components/supabase-provider';

/**
 * Supabase Storage Manager for Custom VRM Avatars (Premium & Ultra Users)
 * 
 * Note: This file is built out for cloud-synced avatars but is pending 
 * final connection into the main UI loop as requested.
 * 
 * Prerequisites:
 * 1. A Supabase storage bucket named 'avatars' must be created.
 * 2. RLS policies must be configured so users can only read/write their own folders: `avatars/${userId}/*`
 */

export type CloudVrmMetadata = {
  id: string;
  name: string;
  path: string;
  url: string;
  createdAt: string;
  size: number;
};

/**
 * Uploads a .vrm file to the user's dedicated folder in the 'avatars' bucket.
 */
export async function uploadAvatarToCloud(userId: string, file: File): Promise<CloudVrmMetadata> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
  const filePath = `${userId}/${fileName}`;

  const { data, error } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    throw new Error(`Failed to upload to cloud: ${error.message}`);
  }

  // Get the public URL for rendering
  const { data: publicUrlData } = supabase.storage
    .from('avatars')
    .getPublicUrl(filePath);

  return {
    id: data.path,
    name: file.name,
    path: data.path,
    url: publicUrlData.publicUrl,
    createdAt: new Date().toISOString(),
    size: file.size
  };
}

/**
 * Lists all custom avatars uploaded by the user to the cloud.
 */
export async function listCloudAvatars(userId: string): Promise<CloudVrmMetadata[]> {
  const { data, error } = await supabase.storage
    .from('avatars')
    .list(userId, {
      limit: 100,
      sortBy: { column: 'created_at', order: 'desc' }
    });

  if (error) {
    console.error('Error fetching cloud avatars:', error);
    return [];
  }

  return data.map((file) => {
    const filePath = `${userId}/${file.name}`;
    const { data: publicUrlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    return {
      id: filePath,
      name: file.name,
      path: filePath,
      url: publicUrlData.publicUrl,
      createdAt: file.created_at || new Date().toISOString(),
      size: file.metadata?.size || 0
    };
  });
}

/**
 * Deletes a specific avatar from the cloud bucket.
 */
export async function deleteCloudAvatar(path: string): Promise<void> {
  const { error } = await supabase.storage
    .from('avatars')
    .remove([path]);

  if (error) {
    throw new Error(`Failed to delete from cloud: ${error.message}`);
  }
}
