package archfixtures.club;

import java.util.UUID;
import org.springframework.data.repository.Repository;

public interface PublicRepository extends Repository<Object, UUID> {
}
