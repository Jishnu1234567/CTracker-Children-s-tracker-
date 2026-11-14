import Link from '../models/Link.js';

// True if `viewer` may see `targetId`'s location data:
// themselves, an admin, or a parent with an accepted link.
export async function canView(viewer, targetId) {
  const id = String(targetId);
  if (String(viewer._id) === id || viewer.role === 'admin') return true;
  const link = await Link.exists({ parent: viewer._id, child: id, status: 'accepted' });
  return Boolean(link);
}

export async function acceptedParents(childId) {
  const links = await Link.find({ child: childId, status: 'accepted' }).populate('parent', 'name email isActive');
  return links.map((l) => l.parent).filter((p) => p && p.isActive);
}

export async function acceptedChildIds(parentId) {
  const links = await Link.find({ parent: parentId, status: 'accepted' }).select('child');
  return links.map((l) => l.child);
}
