import { get } from './base';

interface HallsResponse {
  halls: any[];
  totalItems: number;
  totalPages: number;
}

export const fetchHalls = async (
  setLoading: (loading: boolean) => void,
  currentPage = 1,
  hallsPerPage = 3,
  paginate?: boolean
) => {
  const urlWithPagentaion = `/halls?page=${currentPage}&perPage=${hallsPerPage}`;
  const url = `/halls`;
  try {
    setLoading(true);
    const data = await get<HallsResponse>(paginate ? urlWithPagentaion : url);
    return {
      halls: data.halls || [],
      totalItems: data.totalItems || 0,
      totalPages:
        data.totalPages || Math.ceil((data.totalItems || 0) / hallsPerPage),
    };
  } catch (error: unknown) {
    return { halls: [], totalItems: 0, totalPages: 0 };
  } finally {
    setLoading(false);
  }
};
