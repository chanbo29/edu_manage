<?php

namespace Database\Seeders;

use App\Models\Student;
use App\Models\User;
use App\Support\Activity;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Adds 20 extra active students (with login accounts, password "password").
 * Safe to run more than once: students whose email already exists are skipped.
 *
 *   php artisan db:seed --class=AddTwentyStudentsSeeder
 */
class AddTwentyStudentsSeeder extends Seeder
{
    public function run(): void
    {
        mt_srand(20261214);

        $people = [
            ['Sok', 'Pisey', 'female'], ['Chea', 'Dara', 'male'], ['Kim', 'Sreypich', 'female'], ['Ly', 'Rithy', 'male'],
            ['Heng', 'Sovannary', 'female'], ['Chhun', 'Kosal', 'male'], ['Meas', 'Channary', 'female'], ['Nhem', 'Vibol', 'male'],
            ['Pov', 'Sreynich', 'female'], ['Touch', 'Sambath', 'male'], ['Seng', 'Raksmey', 'female'], ['Yim', 'Bunthoeun', 'male'],
            ['Keo', 'Somaly', 'female'], ['Lim', 'Chanthou', 'male'], ['Ouk', 'Daravy', 'female'], ['Prak', 'Sothea', 'male'],
            ['Vong', 'Sreyleak', 'female'], ['Mao', 'Phearun', 'male'], ['Tep', 'Bopha', 'female'], ['San', 'Visoth', 'male'],
        ];
        $addresses = ['Phnom Penh', 'Sen Sok', 'Chbar Ampov', 'Toul Kork', 'Mean Chey', 'Kandal', 'Takeo', 'Kampong Speu', 'Siem Reap', 'Battambang', 'Prey Veng', 'Kampot'];
        $guardians = ['Vuthy', 'Sopheap', 'Narin', 'Savorn', 'Sokha', 'Chenda', 'Sarin', 'Kanha'];
        $prefixes = ['012', '015', '016', '017', '069', '070', '077', '085', '086', '088', '092', '096', '097', '098'];
        $phone = fn () => $prefixes[array_rand($prefixes)].' '.mt_rand(100, 999).' '.mt_rand(100, 999);

        $password = Hash::make('password');
        $usedCodes = Student::pluck('student_code')->flip();
        $next = 26;
        $added = [];

        DB::transaction(function () use ($people, $addresses, $guardians, $phone, $password, $usedCodes, &$next, &$added) {
            foreach ($people as $i => [$last, $first, $gender]) {
                $email = strtolower($first).'.'.strtolower($last).($i + 26).'@edumanage.test';

                if (User::where('email', $email)->exists()) {
                    continue;
                }

                while (isset($usedCodes["STU".str_pad((string) $next, 5, '0', STR_PAD_LEFT)])) {
                    $next++;
                }
                $code = 'STU'.str_pad((string) $next++, 5, '0', STR_PAD_LEFT);

                $user = User::create([
                    'name' => "{$last} {$first}",
                    'email' => $email,
                    'password' => $password,
                    'role' => User::ROLE_STUDENT,
                ]);
                $user->forceFill(['email_verified_at' => now()])->save();

                $user->student()->create([
                    'student_code' => $code,
                    'gender' => $gender,
                    'date_of_birth' => Carbon::create(mt_rand(2003, 2006), mt_rand(1, 12), mt_rand(1, 28))->toDateString(),
                    'phone' => $phone(),
                    'address' => $addresses[array_rand($addresses)],
                    'guardian_name' => "{$last} ".$guardians[array_rand($guardians)],
                    'guardian_phone' => $phone(),
                    'enrollment_date' => now()->toDateString(),
                    'status' => 'active',
                ]);

                $added[] = "{$code}  {$last} {$first}  <{$email}>";
            }
        });

        if ($added) {
            Activity::log('created', 'Added '.count($added).' students via seeder');
        }

        $this->command?->info('Added '.count($added).' students:');
        foreach ($added as $line) {
            $this->command?->line('  '.$line);
        }
        $this->command?->info('Total students now: '.Student::count());
    }
}
