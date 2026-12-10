import { Injectable } from '@nestjs/common';
import {
  type ListProjectsQueryDto,
  ProjectSortField,
  SortOrder,
} from './dto/list-projects-query.dto.js';
import { type ProjectItem, SEEDED_PROJECTS } from './projects.data.js';

export interface PaginatedProjectsResponse {
  data: ProjectItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

@Injectable()
export class ProjectsService {
  private readonly projects: ProjectItem[] = [...SEEDED_PROJECTS];

  findAll(query: ListProjectsQueryDto): PaginatedProjectsResponse {
    const {
      page = 1,
      limit = 10,
      sort = ProjectSortField.CREATED_AT,
      order = SortOrder.DESC,
      search,
      status,
      startDate,
      endDate,
    } = query;

    // 1. Exercise 4: Filter + Search
    let filtered = this.projects;

    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.code.toLowerCase().includes(term) ||
          p.location.toLowerCase().includes(term),
      );
    }

    if (status) {
      filtered = filtered.filter((p) => p.status === status);
    }

    if (startDate) {
      const fromTs = Date.parse(startDate);
      filtered = filtered.filter((p) => Date.parse(p.startDate) >= fromTs);
    }

    if (endDate) {
      const toTs = Date.parse(endDate);
      filtered = filtered.filter((p) => Date.parse(p.startDate) <= toTs);
    }

    // 2. Exercise 3: Dynamic Sort
    const direction = order === SortOrder.ASC ? 1 : -1;
    const sorted = [...filtered].sort((a, b) => {
      switch (sort) {
        case ProjectSortField.NAME:
          return a.name.localeCompare(b.name) * direction;
        case ProjectSortField.COMPLETION_PERCENTAGE:
          return (a.completionPercentage - b.completionPercentage) * direction;
        case ProjectSortField.TOWER_COUNT:
          return (a.towerCount - b.towerCount) * direction;
        case ProjectSortField.START_DATE:
          return (Date.parse(a.startDate) - Date.parse(b.startDate)) * direction;
        case ProjectSortField.CREATED_AT:
        default:
          return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * direction;
      }
    });

    // 3. Exercise 3: Offset Pagination
    const total = sorted.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const data = sorted.slice(offset, offset + limit);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }
}