
import apiClient from "../apiClient";

export interface VaultFile {
  id: number;
  title: string;
  description: string | null;
  category: "INTERNSHIP" | "INTERVIEW" | "INTERNAL" | "OTHER";
  original_name: string;
  file_size: number;
  created_at: string;
  first_name: string;
  last_name: string;
}

export interface VaultAudit {
  id: number;
  file_title: string;
  action: "VIEW" | "UPLOAD" | "DELETE";
  created_at: string;
  email: string;
  first_name: string;
  last_name: string;
}

class VaultService {
  async getFiles(): Promise<VaultFile[]> {
    const response = await apiClient.get("/vault/files/");
    return response.data;
  }

  async uploadFile(
    title: string,
    description: string,
    category: string,
    file: File
  ) {
    const data = new FormData();

    data.append("title", title);
    data.append("description", description);
    data.append("category", category);
    data.append("file", file);

    const response = await apiClient.post(
      "/vault/files/",
      data
    );

    return response.data;
  }

  async viewFile(id: number): Promise<Blob> {
    const response = await apiClient.get(
      `/vault/files/${id}/view/`,
      { responseType: "blob" }
    );

    return response.data;
  }

  async deleteFile(id: number) {
    return apiClient.delete(`/vault/files/${id}/`);
  }

  async getAuditLogs(): Promise<VaultAudit[]> {
    const response = await apiClient.get("/vault/audit/");
    return response.data;
  }
}

export default new VaultService();
