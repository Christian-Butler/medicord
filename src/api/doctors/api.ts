import { supabase } from "@/supabase/supabase";

export async function getDoctorsBySpecialty(specialty: string) {
  const { data, error } = await supabase
    .from("doctors")
    .select(
      `
      id,
      full_name,
      role,
      specialty,
      bio,
      clinic_name,
      location,
      avatar_url,
      rating,
      years_experience,
      previous_experience,
      qualified_year,
      consultation_fee,
      requires_gp_referral,
      working_days,
      slot_minutes
    `,
    )
    .eq("is_active", true)
    .eq("specialty", specialty)
    .order("full_name", { ascending: true });

  if (error) throw error;

  return data ?? [];
}

export async function searchDoctors(searchQuery: string) {
  const searchPattern = `%${searchQuery}%`;
  const [nameResult, specialtyResult] = await Promise.all([
    supabase
      .from("doctors")
      .select("id, full_name, specialty, avatar_url")
      .eq("is_active", true)
      .ilike("full_name", searchPattern),
    supabase
      .from("doctors")
      .select("id, full_name, specialty, avatar_url")
      .eq("is_active", true)
      .ilike("specialty", searchPattern),
  ]);

  if (nameResult.error) throw nameResult.error;
  if (specialtyResult.error) throw specialtyResult.error;

  const doctorsById = new Map(
    [...(nameResult.data ?? []), ...(specialtyResult.data ?? [])].map((doctor) => [
      doctor.id,
      doctor,
    ] as const),
  );

  return [...doctorsById.values()].sort((first, second) =>
    first.full_name.localeCompare(second.full_name),
  );
}

export async function getDoctorById(id: string) {
  const { data, error } = await supabase
    .from("doctors")
    .select(`
      id,
      full_name,
      specialty,
      bio,
      clinic_name,
      location,
      avatar_url,
      rating,
      years_experience,
      previous_experience,
      qualified_year,
      consultation_fee,
      requires_gp_referral
    `)
    .eq("id", id)
    .single();

  if (error) throw error;

  return data;
}