package com.acropolis.careerplatform.auth.repository;

import com.acropolis.careerplatform.auth.entity.RefreshToken;
import org.springframework.data.jpa.repository.*;

public interface TokenRepository extends JpaRepository<RefreshToken, Long> {
    // A concurrent request can only consume the row if the first transaction rolls back.
    @Modifying
    @Query("delete from RefreshToken t where t.tokenHash = :hash and t.expiresAt > CURRENT_TIMESTAMP")
    int consume(String hash);
}
