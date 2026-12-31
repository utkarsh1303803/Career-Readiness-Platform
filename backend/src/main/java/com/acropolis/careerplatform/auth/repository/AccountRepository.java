package com.acropolis.careerplatform.auth.repository;

import com.acropolis.careerplatform.auth.entity.Account;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountRepository extends JpaRepository<Account, Long> {
    Optional<Account> findByEmail(String email);
}
