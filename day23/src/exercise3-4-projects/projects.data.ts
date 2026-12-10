import { ProjectStatus } from './dto/list-projects-query.dto.js';

export interface ProjectItem {
  id: string;
  code: string;
  name: string;
  location: string;
  status: ProjectStatus;
  towerCount: number;
  completionPercentage: number;
  startDate: string;
  createdAt: string;
}

export const SEEDED_PROJECTS: ProjectItem[] = [
  { id: 'proj-001', code: 'NRQ-001', name: 'Skyline Tower Residences', location: 'Whitefield, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 4, completionPercentage: 78, startDate: '2024-02-15', createdAt: '2024-02-10T09:00:00.000Z' },
  { id: 'proj-002', code: 'NRQ-002', name: 'Emerald Business Tower', location: 'HITEC City, Hyderabad', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 64, startDate: '2024-05-01', createdAt: '2024-04-20T10:30:00.000Z' },
  { id: 'proj-003', code: 'NRQ-003', name: 'Deccan Vista Villas', location: 'Gachibowli, Hyderabad', status: ProjectStatus.COMPLETED, towerCount: 1, completionPercentage: 100, startDate: '2023-03-10', createdAt: '2023-03-01T08:15:00.000Z' },
  { id: 'proj-004', code: 'NRQ-004', name: 'Prestige Apex Tower', location: 'Electronic City, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 5, completionPercentage: 45, startDate: '2024-08-12', createdAt: '2024-08-01T11:45:00.000Z' },
  { id: 'proj-005', code: 'NRQ-005', name: 'Greenfield Logistics Park', location: 'Sri City, Andhra Pradesh', status: ProjectStatus.ON_HOLD, towerCount: 3, completionPercentage: 30, startDate: '2024-01-20', createdAt: '2024-01-12T07:20:00.000Z' },
  { id: 'proj-006', code: 'NRQ-006', name: 'Horizon Heights Tower', location: 'OMR, Chennai', status: ProjectStatus.ACTIVE, towerCount: 3, completionPercentage: 82, startDate: '2024-03-18', createdAt: '2024-03-10T14:00:00.000Z' },
  { id: 'proj-007', code: 'NRQ-007', name: 'Metro Central Plaza', location: 'MG Road, Bangalore', status: ProjectStatus.COMPLETED, towerCount: 2, completionPercentage: 100, startDate: '2023-06-01', createdAt: '2023-05-22T09:10:00.000Z' },
  { id: 'proj-008', code: 'NRQ-008', name: 'Coastal Breeze Towers', location: 'Visakhapatnam, Andhra Pradesh', status: ProjectStatus.ACTIVE, towerCount: 4, completionPercentage: 55, startDate: '2025-01-10', createdAt: '2025-01-02T10:00:00.000Z' },
  { id: 'proj-009', code: 'NRQ-009', name: 'TechHub Innovation Campus', location: 'Sarjapur, Bangalore', status: ProjectStatus.PLANNING, towerCount: 6, completionPercentage: 5, startDate: '2026-04-01', createdAt: '2026-03-15T12:00:00.000Z' },
  { id: 'proj-010', code: 'NRQ-010', name: 'Crestline Tower Annex', location: 'Baner, Pune', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 71, startDate: '2023-11-15', createdAt: '2023-11-05T09:30:00.000Z' },
  { id: 'proj-011', code: 'NRQ-011', name: 'Lotus Courtyard Apartments', location: 'Tirupati, Andhra Pradesh', status: ProjectStatus.ACTIVE, towerCount: 3, completionPercentage: 60, startDate: '2024-09-05', createdAt: '2024-08-28T08:00:00.000Z' },
  { id: 'proj-012', code: 'NRQ-012', name: 'Orion Corporate Tower', location: 'Hebbal, Bangalore', status: ProjectStatus.COMPLETED, towerCount: 2, completionPercentage: 100, startDate: '2024-01-05', createdAt: '2024-01-02T11:00:00.000Z' },
  { id: 'proj-013', code: 'NRQ-013', name: 'Pinnacle Medical Center', location: 'Vijayawada, Andhra Pradesh', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 40, startDate: '2025-03-20', createdAt: '2025-03-10T13:15:00.000Z' },
  { id: 'proj-014', code: 'NRQ-014', name: 'Silverline Tower One', location: 'Hinjewadi, Pune', status: ProjectStatus.ON_HOLD, towerCount: 3, completionPercentage: 22, startDate: '2024-06-15', createdAt: '2024-06-01T15:30:00.000Z' },
  { id: 'proj-015', code: 'NRQ-015', name: 'Sunridge Residential Enclave', location: 'Yelahanka, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 5, completionPercentage: 88, startDate: '2024-04-10', createdAt: '2024-04-01T09:45:00.000Z' },
  { id: 'proj-016', code: 'NRQ-016', name: 'Nirman Twin Towers', location: 'Financial District, Hyderabad', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 91, startDate: '2024-07-01', createdAt: '2024-06-25T10:00:00.000Z' },
  { id: 'proj-017', code: 'NRQ-017', name: 'Riverfront Commercial Hub', location: 'Amaravati, Andhra Pradesh', status: ProjectStatus.PLANNING, towerCount: 4, completionPercentage: 10, startDate: '2026-06-01', createdAt: '2026-05-10T08:40:00.000Z' },
  { id: 'proj-018', code: 'NRQ-018', name: 'Summit Tower Suites', location: 'Koramangala, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 1, completionPercentage: 52, startDate: '2025-05-15', createdAt: '2025-05-01T16:20:00.000Z' },
  { id: 'proj-019', code: 'NRQ-019', name: 'Heritage Square Mall', location: 'Mysuru, Karnataka', status: ProjectStatus.COMPLETED, towerCount: 1, completionPercentage: 100, startDate: '2023-08-20', createdAt: '2023-08-10T10:10:00.000Z' },
  { id: 'proj-020', code: 'NRQ-020', name: 'Vanguard Data Center', location: 'Navi Mumbai, Maharashtra', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 67, startDate: '2025-02-01', createdAt: '2025-01-20T09:00:00.000Z' },
  { id: 'proj-021', code: 'NRQ-021', name: 'Vertex Sky Tower', location: 'Bellandur, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 4, completionPercentage: 35, startDate: '2025-09-10', createdAt: '2025-09-01T11:30:00.000Z' },
  { id: 'proj-022', code: 'NRQ-022', name: 'Banyan Tree Residency', location: 'Coimbatore, Tamil Nadu', status: ProjectStatus.COMPLETED, towerCount: 3, completionPercentage: 100, startDate: '2023-09-01', createdAt: '2023-08-25T14:50:00.000Z' },
  { id: 'proj-023', code: 'NRQ-023', name: 'Zenith Tower Park', location: 'Kochi, Kerala', status: ProjectStatus.ON_HOLD, towerCount: 2, completionPercentage: 18, startDate: '2025-04-01', createdAt: '2025-03-22T12:15:00.000Z' },
  { id: 'proj-024', code: 'NRQ-024', name: 'Astra Industrial Sheds', location: 'Hosur, Tamil Nadu', status: ProjectStatus.ACTIVE, towerCount: 3, completionPercentage: 74, startDate: '2024-11-01', createdAt: '2024-10-20T08:30:00.000Z' },
  { id: 'proj-025', code: 'NRQ-025', name: 'Meridian Signature Tower', location: 'Indiranagar, Bangalore', status: ProjectStatus.ACTIVE, towerCount: 2, completionPercentage: 28, startDate: '2026-01-15', createdAt: '2026-01-05T10:45:00.000Z' },
];