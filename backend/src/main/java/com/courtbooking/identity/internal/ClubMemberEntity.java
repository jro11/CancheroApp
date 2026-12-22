package com.courtbooking.identity.internal;

import com.courtbooking.identity.ClubRole;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "club_member")
public class ClubMemberEntity {

    @EmbeddedId
    private ClubMemberId id;
    @Enumerated(EnumType.STRING)
    private ClubRole role;
    private Instant createdAt;

    protected ClubMemberEntity() {
    }

    public ClubMemberId getId() {
        return id;
    }

    public ClubRole getRole() {
        return role;
    }
}
