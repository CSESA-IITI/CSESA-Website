import apiClient from '../apiClient';

export interface SystemStats {
  totalUsers: number;
  totalEvents: number;
  totalProjects: number;
  activeMembers: number;
  upcomingEvents: number;
}

// Live counts for the About page. A failed request counts as 0 instead of showing made-up numbers.
class SystemService {
  async getSystemStats(): Promise<SystemStats> {
    const [users, projects, events] = await Promise.allSettled([
      apiClient.get('/admin/users/'),
      apiClient.get('/projects/'),
      apiClient.get('/events/'),
    ]);
    const list = (result: PromiseSettledResult<{ data: unknown }>) =>
      result.status === 'fulfilled' && Array.isArray(result.value.data) ? result.value.data : [];

    const memberList = list(users);
    const eventList = list(events) as { date: string }[];
    const now = new Date();
    return {
      totalUsers: memberList.length,
      activeMembers: memberList.length,
      totalProjects: list(projects).length,
      totalEvents: eventList.length,
      upcomingEvents: eventList.filter((event) => new Date(event.date) > now).length,
    };
  }
}

export default new SystemService();
